from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    role = db.Column(db.String(20), default='citizen') # citizen, volunteer, ngo, admin
    points = db.Column(db.Integer, default=0)
    reports = db.relationship('Report', backref='author', lazy=True)
    drives_organized = db.relationship('Drive', backref='organizer', lazy=True)

class Report(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    image_url = db.Column(db.String(255), nullable=True) # Could be base64 for simplicity in demo
    lat = db.Column(db.Float, nullable=False)
    lng = db.Column(db.Float, nullable=False)
    waste_type = db.Column(db.String(50), nullable=True) # plastic, organic, e-waste (from AI)
    severity = db.Column(db.String(20), nullable=True) # low, medium, high (from AI)
    status = db.Column(db.String(20), default='reported') # reported, cleaning, resolved
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

class Drive(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=True)
    lat = db.Column(db.Float, nullable=False)
    lng = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='planned') # planned, active, completed
    suggested_volunteers = db.Column(db.Integer, nullable=True) # from AI
    suggested_hours = db.Column(db.Float, nullable=True) # from AI
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)
    organizer_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    funds_raised = db.Column(db.Float, default=0.0)
    funds_goal = db.Column(db.Float, nullable=True)
