// Camera functionality
let stream = null;
let capturedImage = null;

// Camera button click handler
document.getElementById('camera-btn').addEventListener('click', async () => {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                facingMode: 'environment', // Use back camera on mobile
                width: { ideal: 1280 },
                height: { ideal: 720 }
            } 
        });
        
        const video = document.getElementById('camera-video');
        video.srcObject = stream;
        document.getElementById('camera-modal').style.display = 'block';
        
        // Show capture button, hide retake and send
        document.getElementById('capture-btn').style.display = 'block';
        document.getElementById('retake-btn').style.display = 'none';
        document.getElementById('send-photo-btn').style.display = 'none';
        document.getElementById('camera-canvas').style.display = 'none';
        video.style.display = 'block';
        
    } catch (err) {
        console.error('❌ Camera access error:', err);
        alert('Unable to access camera. Please check permissions.');
    }
});

// Close camera modal
document.getElementById('close-camera').addEventListener('click', () => {
    closeCamera();
});

// Capture photo
document.getElementById('capture-btn').addEventListener('click', () => {
    const video = document.getElementById('camera-video');
    const canvas = document.getElementById('camera-canvas');
    const context = canvas.getContext('2d');
    
    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert canvas to blob
    canvas.toBlob((blob) => {
        capturedImage = blob;
        
        // Show captured image, hide video
        video.style.display = 'none';
        canvas.style.display = 'block';
        
        // Show retake and send buttons, hide capture
        document.getElementById('capture-btn').style.display = 'none';
        document.getElementById('retake-btn').style.display = 'block';
        document.getElementById('send-photo-btn').style.display = 'block';
    }, 'image/jpeg', 0.8);
});

// Retake photo
document.getElementById('retake-btn').addEventListener('click', () => {
    capturedImage = null;
    document.getElementById('camera-canvas').style.display = 'none';
    document.getElementById('camera-video').style.display = 'block';
    document.getElementById('capture-btn').style.display = 'block';
    document.getElementById('retake-btn').style.display = 'none';
    document.getElementById('send-photo-btn').style.display = 'none';
});

// Send captured photo
document.getElementById('send-photo-btn').addEventListener('click', () => {
    if (capturedImage) {
        console.log("📷 Photo captured, size:", capturedImage.size, "bytes");
        
        // Close camera modal but keep the captured image
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            stream = null;
        }
        document.getElementById('camera-modal').style.display = 'none';
        
        // Reset button states
        document.getElementById('capture-btn').style.display = 'block';
        document.getElementById('retake-btn').style.display = 'none';
        document.getElementById('send-photo-btn').style.display = 'none';
        document.getElementById('camera-video').style.display = 'block';
        document.getElementById('camera-canvas').style.display = 'none';
        
        // Don't show the image here - just show the indicator
        // The image will be displayed when the form is submitted
        
        // Focus on text input for user to add message
        document.getElementById('user-text').focus();
        
        // Don't reset capturedImage here - keep it for form submission
        
        // Show indicator that photo is ready to send
        document.getElementById('captured-indicator').style.display = 'block';
        
        console.log("✅ Photo ready to send, capturedImage exists:", !!capturedImage);
        console.log("📊 Photo details - Size:", capturedImage.size, "Type:", capturedImage.type);
        
        // Add a small preview in the indicator to confirm photo is ready
        const indicator = document.getElementById('captured-indicator');
        const photoPreview = URL.createObjectURL(capturedImage);
        indicator.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <img src="${photoPreview}" style="width: 40px; height: 40px; border-radius: 8px; object-fit: cover; border: 2px solid #00ff00;">
                <span>📷 Photo ready to send (${Math.round(capturedImage.size/1024)}KB)</span>
                <button type="button" id="test-photo-btn" class="test-btn">Test Photo</button>
            </div>
        `;
    } else {
        console.error("❌ No captured image to send!");
    }
});

// Test button to check captured image - use event delegation since button is created dynamically
document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'test-photo-btn') {
        console.log("🧪 Test button clicked");
        console.log("📷 capturedImage exists:", !!capturedImage);
        if (capturedImage) {
            console.log("📊 capturedImage details:", {
                size: capturedImage.size,
                type: capturedImage.type,
                lastModified: capturedImage.lastModified
            });
            
            // Test manual form submission
            console.log("🚀 Testing manual form submission...");
            const form = document.getElementById('chat-form');
            const submitEvent = new Event('submit', { bubbles: true, cancelable: true });
            form.dispatchEvent(submitEvent);
        }
    }
});

// Close camera function
function closeCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    document.getElementById('camera-modal').style.display = 'none';
    // Don't reset capturedImage here - let it persist for form submission
    
    // Reset all button states
    document.getElementById('capture-btn').style.display = 'block';
    document.getElementById('retake-btn').style.display = 'none';
    document.getElementById('send-photo-btn').style.display = 'none';
    document.getElementById('camera-video').style.display = 'block';
    document.getElementById('camera-canvas').style.display = 'none';
}

// Form submission
document.getElementById('chat-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    console.log("📤 Form submitted");

    const chatWindow = document.getElementById('chat-window');
    const userText = document.getElementById('user-text').value.trim();
    const imageFile = document.getElementById('image-upload').files[0];

    console.log("🔍 Form validation - userText:", !!userText, "imageFile:", !!imageFile, "capturedImage:", !!capturedImage);
    
    if (!userText && !imageFile && !capturedImage) {
        console.warn("⚠️ No message or image provided");
        return;
    }

    // Show user's message
    if (userText) {
        const timestamp = new Date().toLocaleTimeString();
        chatWindow.innerHTML += `<div class="message user">${userText}<span class="message-time">${timestamp}</span></div>`;
    }
    
    // Show uploaded image
    if (imageFile) {
        const imgURL = URL.createObjectURL(imageFile);
        chatWindow.innerHTML += `<img src="${imgURL}" class="chat-image">`;
    }
    
    // Show captured camera image
    if (capturedImage) {
        const imgURL = URL.createObjectURL(capturedImage);
        const photoTimestamp = new Date().toLocaleTimeString();
        chatWindow.innerHTML += `<div class="message user">📷 Photo captured<span class="message-time">${photoTimestamp}</span></div>`;
        chatWindow.innerHTML += `<img src="${imgURL}" class="chat-image">`;
    }
    
    chatWindow.scrollTop = chatWindow.scrollHeight;

    let formData = new FormData();
    formData.append('message', userText);
    if (imageFile) {
        formData.append('image', imageFile);
        console.log("📁 Added uploaded image to FormData");
    }
    if (capturedImage) {
        formData.append('image', capturedImage);
        console.log("📷 Added captured camera image to FormData");
    }

    console.log("📦 Sending FormData to backend...");
    console.log("📊 FormData contents:", {
        message: userText,
        hasImageFile: !!imageFile,
        hasCapturedImage: !!capturedImage
    });

    try {
        // Add thinking indicator
        const thinkingId = 'thinking-' + Date.now();
        chatWindow.innerHTML += `<div id="${thinkingId}" class="message bot thinking">🤔 Thinking...<span class="message-time">${new Date().toLocaleTimeString()}</span></div>`;
        chatWindow.scrollTop = chatWindow.scrollHeight;

        const res = await fetch('/chat', { method: 'POST', body: formData });

        console.log("📥 Got response status:", res.status);

        if (!res.ok) {
            const errText = await res.text();
            throw new Error(`Server error: ${res.status} ${errText}`);
        }

        // Remove thinking indicator and show response
        document.getElementById(thinkingId).remove();
        
        const data = await res.json();
        console.log("✅ Got JSON reply:", data);

        const timestamp = new Date().toLocaleTimeString();
        chatWindow.innerHTML += `<div class="message bot">${data.reply}<span class="message-time">${timestamp}</span></div>`;
    } catch (err) {
        console.error("❌ Fetch error:", err);
        const timestamp = new Date().toLocaleTimeString();
        chatWindow.innerHTML += `<div class="message bot error">❌ Error: ${err.message}<span class="message-time">${timestamp}</span></div>`;
    }

    chatWindow.scrollTop = chatWindow.scrollHeight;

    document.getElementById('user-text').value = '';
    document.getElementById('image-upload').value = '';
    capturedImage = null; // Reset captured image
    document.getElementById('captured-indicator').style.display = 'none'; // Hide indicator
});
