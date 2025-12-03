// ======  Replace with your Firebase config from the console  ======
const firebaseConfig = {
   apiKey: "AIzaSyAksy2soQ2O2revzlrG2Dxy3fRyMEPa1-0",
    authDomain: "admission-form-c9c71.firebaseapp.com",
    projectId: "admission-form-c9c71",
    storageBucket: "admission-form-c9c71.firebasestorage.app",
    messagingSenderId: "111970340164",
    appId: "1:111970340164:web:b3a78e6c1be2f6c4315b11"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const storage = firebase.storage();

// DOM refs
const form = document.getElementById('admissionForm');
const submitBtn = document.getElementById('submitBtn');
const resetBtn = document.getElementById('resetBtn');
const statusEl = document.getElementById('status');
const previewImg = document.getElementById('previewImg');

// Utility validators
function showError(id, msg) { document.getElementById('err-' + id).textContent = msg || ''; }
function validateCNIC(value) {
    // allow 13 digits or formatted xxxxx-xxxxxxx-x
    const digits = value.replace(/-/g, '');
    return /^[0-9]{13}$/.test(digits);
}
function validatePhone(value) {
    const digits = value.replace(/[^0-9]/g, '');
    return /^[0-9]{10,13}$/.test(digits);
}
function validateEmail(value) {
    if (!value) return true; // optional
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// Photo preview and validation
const photoInput = document.getElementById('photo');
let selectedPhotoFile = null;
photoInput.addEventListener('change', (e) => {
    const f = e.target.files[0];
    selectedPhotoFile = null;
    previewImg.src = '';
    showError('photo', '');
    if (!f) return;
    if (!/^image\/(jpeg|png|jpg)$/.test(f.type)) {
        showError('photo', 'Only JPG and PNG images are allowed.');
        photoInput.value = '';
        return;
    }
    if (f.size > 2 * 1024 * 1024) {
        showError('photo', 'Image is too large. Maximum 2MB allowed.');
        photoInput.value = '';
        return;
    }
    selectedPhotoFile = f;
    const reader = new FileReader();
    reader.onload = () => previewImg.src = reader.result;
    reader.readAsDataURL(f);
});

// Reset functionality
resetBtn.addEventListener('click', () => {
    form.reset(); previewImg.src = ''; selectedPhotoFile = null;
    document.querySelectorAll('.error').forEach(el => el.textContent = '');
});

// Main validation & submit
form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    // clear errors
    document.querySelectorAll('.error').forEach(el => el.textContent = '');

    const data = {
        fullName: document.getElementById('fullName').value.trim(),
        fatherName: document.getElementById('fatherName').value.trim(),
        cnic: document.getElementById('cnic').value.trim(),
        dob: document.getElementById('dob').value,
        gender: document.getElementById('gender').value,
        phone: document.getElementById('phone').value.trim(),
        email: document.getElementById('email').value.trim(),
        address: document.getElementById('address').value.trim(),
        city: document.getElementById('city').value.trim(),
        education: document.getElementById('education').value,
        course: document.getElementById('course').value,
        experience: document.getElementById('experience').value.trim(),
        agreed: document.getElementById('agree').checked
    };

    // field-by-field validation
    let valid = true;
    if (!data.fullName) { showError('fullName', 'Full name is required.'); valid = false; }
    if (!data.fatherName) { showError('fatherName', 'Father/guardian name is required.'); valid = false; }
    if (!validateCNIC(data.cnic)) { showError('cnic', 'Enter a valid 13-digit CNIC.'); valid = false; }
    if (!data.dob) { showError('dob', 'Date of birth is required.'); valid = false; }
    if (!data.gender) { showError('gender', 'Choose your gender.'); valid = false; }
    if (!validatePhone(data.phone)) { showError('phone', 'Enter a valid phone number (10-13 digits).'); valid = false; }
    if (!validateEmail(data.email)) { showError('email', 'Email looks invalid.'); valid = false; }
    if (!data.address) { showError('address', 'Address is required.'); valid = false; }
    if (!data.city) { showError('city', 'City is required.'); valid = false; }
    if (!data.education) { showError('education', 'Select your education.'); valid = false; }
    if (!data.course) { showError('course', 'Select a course.'); valid = false; }
    if (!data.agreed) { showError('agree', 'You must agree to the terms.'); valid = false; }

    if (!valid) return;

    // disable button and show status
    submitBtn.disabled = true; submitBtn.textContent = 'Submitting...';
    statusEl.textContent = 'Submitting application — please wait...';

    try {
        // 1) create an application document with basic fields
        const docRef = await db.collection('admissions').add({
            fullName: data.fullName,
            fatherName: data.fatherName,
            cnic: data.cnic.replace(/-/g, ''),
            dob: data.dob,
            gender: data.gender,
            phone: data.phone,
            email: data.email || null,
            address: data.address,
            city: data.city,
            education: data.education,
            course: data.course,
            experience: data.experience || null,
            agreed: data.agreed,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            photoURL: null
        });

        // 2) if photo attached, upload to Storage and update doc
        if (selectedPhotoFile) {
            const storageRef = storage.ref().child(`applicants/${docRef.id}/photo_${Date.now()}.jpg`);
            const uploadTask = storageRef.put(selectedPhotoFile);

            // show progress
            uploadTask.on('state_changed', (snapshot) => {
                const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
                statusEl.textContent = `Uploading photo: ${pct}%`;
            });

            await uploadTask; // wait for completion
            const url = await storageRef.getDownloadURL();
            await docRef.update({ photoURL: url });
        }

        statusEl.textContent = 'Application submitted successfully.';
        submitBtn.textContent = 'Submitted ✓';

        // optional: show assigned id and reset after short time
        alert('Application submitted successfully. Reference ID: ' + docRef.id);
        form.reset(); previewImg.src = ''; selectedPhotoFile = null;
        submitBtn.disabled = false; submitBtn.textContent = 'Submit application';

    } catch (err) {
        console.error(err);
        statusEl.textContent = 'Error submitting application. See console for details.';
        alert('Submission failed: ' + (err.message || err));
        submitBtn.disabled = false; submitBtn.textContent = 'Submit application';
    }
}); 

