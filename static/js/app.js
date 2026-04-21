document.addEventListener('DOMContentLoaded', () => {
    
    // --- Navigation Logic ---
    const tabs = document.querySelectorAll('.nav-links li');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            contents.forEach(c => c.classList.remove('active'));
            
            tab.classList.add('active');
            const target = tab.getAttribute('data-tab');
            document.getElementById(target).classList.add('active');

            if(target === 'dashboard') loadDashboard();
            if(target === 'drives') loadDrives();
        });
    });

    // --- Global State ---
    let currentUploadBase64 = null;
    let currentLocation = null; // {lat, lng}

    // --- Dashboard ---
    function loadDashboard() {
        fetch('http://127.0.0.1:5000/api/dashboard')
            .then(res => res.json())
            .then(data => {
                document.getElementById('stat-waste').innerText = data.total_waste_kg;
                document.getElementById('stat-co2').innerText = data.co2_reduction_kg;
                document.getElementById('stat-drives').innerText = data.total_drives;
                document.getElementById('stat-points').innerText = data.user_points;
                document.getElementById('nav-points').innerText = `${data.user_points} Pts • Level ${Math.floor(data.user_points/100) + 1}`;
                
                // Mock activity
                const activities = [
                    "Sarah J. joined 'Downtown Park Cleanup'",
                    "Mark D. reported e-waste near Main St.",
                    "Demo User earned 10 pts for reporting"
                ];
                const list = document.getElementById('activity-list');
                list.innerHTML = '';
                activities.forEach(a => {
                    list.innerHTML += `<li><i class="ph ph-check-circle"></i> ${a}</li>`;
                });
            });
    }

    // --- Report / Upload Logic ---
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    const previewImage = document.getElementById('preview-image');
    const submitBtn = document.getElementById('submit-report');

    uploadArea.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', (e) => {
        if(e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (evt) => {
                currentUploadBase64 = evt.target.result;
                previewImage.src = currentUploadBase64;
                previewImage.style.display = 'block';
                uploadArea.querySelector('i').style.display = 'none';
                uploadArea.querySelector('p').style.display = 'none';
                submitBtn.classList.remove('disabled');
            }
            reader.readAsDataURL(e.target.files[0]);
        }
    });

    submitBtn.addEventListener('click', () => {
        if(submitBtn.classList.contains('disabled')) return;
        
        submitBtn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Analyzing...';
        submitBtn.classList.add('disabled');

        // Mock Geo-location around NYC for demo purposes
        const mockLat = 40.7128 + (Math.random() - 0.5) * 0.05;
        const mockLng = -74.0060 + (Math.random() - 0.5) * 0.05;
        currentLocation = {lat: mockLat, lng: mockLng};

        fetch('http://127.0.0.1:5000/api/upload_report', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                image: currentUploadBase64,
                lat: mockLat,
                lng: mockLng
            })
        })
        .then(res => res.json())
        .then(data => {
            submitBtn.style.display = 'none';
            const resDiv = document.getElementById('ai-analysis-result');
            resDiv.classList.remove('hidden');
            
            document.getElementById('res-severity').innerText = `Severity: ${data.ai_analysis.severity.toUpperCase()}`;
            document.getElementById('res-type').innerText = `Type: ${data.ai_analysis.waste_type.toUpperCase()}`;
            
            if(data.ai_analysis.severity === 'high') {
                document.getElementById('res-severity').style.color = '#ff6b6b';
            }
            
            // Re-fetch map data
            if(typeof fetchReportsForMap === 'function') fetchReportsForMap();
            loadDashboard();
        });
    });

    // --- Drives Logic ---
    function loadDrives() {
        fetch('http://127.0.0.1:5000/api/drives')
            .then(res => res.json())
            .then(data => {
                const grid = document.getElementById('drives-list');
                grid.innerHTML = '';
                data.forEach(d => {
                    grid.innerHTML += `
                        <div class="drive-card glass">
                            <h3>${d.title}</h3>
                            <p><i class="ph ph-map-pin"></i> ${d.lat.toFixed(3)}, ${d.lng.toFixed(3)}</p>
                            <p><i class="ph ph-users"></i> Volunteers: ${d.suggested_volunteers || 'TBD'}</p>
                            <p><i class="ph ph-clock"></i> Est. Time: ${d.suggested_hours ? d.suggested_hours.toFixed(1) + 'h' : 'TBD'}</p>
                            <div class="progress-container">
                                <span style="font-size: 0.8rem; color: #aaa;">Funding Progress ($${d.funds_raised} raised)</span>
                                <div class="progress-bar">
                                    <div class="progress-fill" style="width: ${Math.min((d.funds_raised / 500) * 100, 100)}%"></div>
                                </div>
                            </div>
                            <button class="btn secondary-btn" style="width: 100%; margin-top: 10px;">Join Drive</button>
                        </div>
                    `;
                });
            });
    }

    // Modal Logic
    const modal = document.getElementById('drive-modal');
    const btnCreateDrive = document.getElementById('btn-create-drive');
    const closeBtn = document.querySelector('.close-btn');

    btnCreateDrive.addEventListener('click', () => {
        modal.style.display = 'flex';
        // Mock AI suggesting values based on previous report's severity
        const severityTxt = document.getElementById('res-severity').innerText.toLowerCase();
        let vols = 5, hrs = 2.0;
        if(severityTxt.includes('high')) { vols = 15; hrs = 4.5; }
        else if(severityTxt.includes('medium')) { vols = 8; hrs = 2.5; }
        
        document.getElementById('sug-volunteers').innerText = vols;
        document.getElementById('sug-hours').innerText = hrs;
    });

    closeBtn.addEventListener('click', () => modal.style.display = 'none');

    document.getElementById('drive-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('drive-title').value;
        const severityTxt = document.getElementById('res-severity').innerText.toLowerCase().replace('severity: ', '');
        
        fetch('http://127.0.0.1:5000/api/create_drive', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                title: title,
                lat: currentLocation.lat,
                lng: currentLocation.lng,
                severity: severityTxt
            })
        })
        .then(res => res.json())
        .then(data => {
            modal.style.display = 'none';
            alert('Drive created successfully! AI Planning applied.');
            // Go to drives tab
            document.querySelector('[data-tab="drives"]').click();
        });
    });

    // --- Voice Assistant Mock ---
    const voiceBtn = document.getElementById('voice-btn');
    voiceBtn.addEventListener('click', () => {
        voiceBtn.classList.toggle('listening');
        if(voiceBtn.classList.contains('listening')) {
            // Mock Voice recognition
            setTimeout(() => {
                alert("Voice Assistant: 'Reporting heavy plastic waste at your current location.'");
                document.querySelector('[data-tab="report"]').click();
                voiceBtn.classList.remove('listening');
            }, 2000);
        }
    });

    // Initial Load
    loadDashboard();
});
