import os
import random
from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
from models import db, User, Report, Drive

app = Flask(__name__)
CORS(app)

# Database config
basedir = os.path.abspath(os.path.dirname(__name__))
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'cleanconnect.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

# --- MOCK AI FUNCTIONS ---
def mock_analyze_image(image_data):
    # Simulate AI processing delay and classification
    types = ['plastic', 'organic', 'e-waste', 'mixed']
    severities = ['low', 'medium', 'high']
    return {
        'waste_type': random.choice(types),
        'severity': random.choice(severities)
    }

def mock_drive_planning(severity):
    # Basic heuristics simulating an AI planner
    if severity == 'high':
        return {'suggested_volunteers': random.randint(10, 20), 'suggested_hours': random.uniform(3.0, 5.0)}
    elif severity == 'medium':
        return {'suggested_volunteers': random.randint(5, 10), 'suggested_hours': random.uniform(1.5, 3.0)}
    else:
        return {'suggested_volunteers': random.randint(2, 5), 'suggested_hours': random.uniform(0.5, 1.5)}

# --- ROUTES ---

@app.before_first_request
def create_tables():
    db.create_all()
    # Create a dummy user if none exists
    if not User.query.first():
        dummy = User(username='DemoUser', role='citizen', points=150)
        db.session.add(dummy)
        db.session.commit()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/upload_report', methods=['POST'])
def upload_report():
    data = request.json
    lat = data.get('lat')
    lng = data.get('lng')
    image_data = data.get('image') # Base64 string expected in this demo

    # 1. AI Analysis
    ai_result = mock_analyze_image(image_data)
    
    # 2. Save Report
    user = User.query.first() # Get the demo user
    new_report = Report(
        lat=lat, 
        lng=lng, 
        waste_type=ai_result['waste_type'],
        severity=ai_result['severity'],
        user_id=user.id,
        image_url=image_data[:100] + "..." if image_data else None # Just storing a snippet for demo
    )
    
    # Reward user points for reporting
    user.points += 10
    
    db.session.add(new_report)
    db.session.commit()

    return jsonify({
        'status': 'success',
        'report_id': new_report.id,
        'ai_analysis': ai_result,
        'points_awarded': 10
    })

@app.route('/api/reports', methods=['GET'])
def get_reports():
    reports = Report.query.all()
    result = []
    for r in reports:
        result.append({
            'id': r.id,
            'lat': r.lat,
            'lng': r.lng,
            'waste_type': r.waste_type,
            'severity': r.severity,
            'status': r.status,
            'timestamp': r.timestamp.isoformat()
        })
    return jsonify(result)

@app.route('/api/create_drive', methods=['POST'])
def create_drive():
    data = request.json
    lat = data.get('lat')
    lng = data.get('lng')
    title = data.get('title', 'Community Clean Drive')
    severity = data.get('severity', 'medium')
    
    # 1. AI Planning
    plan = mock_drive_planning(severity)
    
    # 2. Save Drive
    user = User.query.first()
    new_drive = Drive(
        title=title,
        lat=lat,
        lng=lng,
        suggested_volunteers=plan['suggested_volunteers'],
        suggested_hours=plan['suggested_hours'],
        organizer_id=user.id
    )
    db.session.add(new_drive)
    db.session.commit()
    
    return jsonify({
        'status': 'success',
        'drive_id': new_drive.id,
        'ai_plan': plan
    })

@app.route('/api/drives', methods=['GET'])
def get_drives():
    drives = Drive.query.all()
    result = []
    for d in drives:
        result.append({
            'id': d.id,
            'title': d.title,
            'lat': d.lat,
            'lng': d.lng,
            'status': d.status,
            'suggested_volunteers': d.suggested_volunteers,
            'suggested_hours': d.suggested_hours,
            'funds_raised': d.funds_raised
        })
    return jsonify(result)

@app.route('/api/dashboard', methods=['GET'])
def get_dashboard_stats():
    total_reports = Report.query.count()
    total_drives = Drive.query.count()
    user = User.query.first()
    
    # Dummy calculation for CO2 and Waste
    total_waste_kg = total_reports * 15.5
    co2_reduction_kg = total_waste_kg * 0.8
    
    return jsonify({
        'total_reports': total_reports,
        'total_drives': total_drives,
        'user_points': user.points if user else 0,
        'total_waste_kg': round(total_waste_kg, 1),
        'co2_reduction_kg': round(co2_reduction_kg, 1)
    })

if __name__ == '__main__':
    app.run(debug=True, port=5000)
