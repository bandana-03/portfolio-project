// ------------------- User ID Setup -------------------
const userId = localStorage.getItem("userId") || crypto.randomUUID();
localStorage.setItem("userId", userId);

// ------------------- DOM Elements -------------------
const form = document.getElementById("userForm");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const filesInput = document.getElementById("files");
const dropZone = document.getElementById("dropZone");
const fileList = document.getElementById("fileList");

// ------------------- Load user data -------------------
async function loadUserData() {
  try {
    const res = await fetch(`http://localhost:5000/api/user?userId=${userId}`);
    const user = await res.json();

    if (user.name) nameInput.value = user.name;
    if (user.email) emailInput.value = user.email;

    fileList.innerHTML = "";
    if (user.files && user.files.length > 0) {
      user.files.forEach(f => {
        const li = document.createElement("li");
        li.innerHTML = `
          <a href="http://localhost:5000/uploads/${userId}/${f.filename}" target="_blank">${f.originalname}</a>
          <button onclick="deleteFile('${f.filename}')">Delete</button>
        `;
        fileList.appendChild(li);
      });
    }
  } catch (err) {
    console.error("Error loading user data:", err);
  }
}

// ------------------- Drag & Drop -------------------
dropZone.addEventListener("click", () => filesInput.click());

dropZone.addEventListener("dragover", e => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", e => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  filesInput.files = e.dataTransfer.files;
});

// ------------------- Handle form submit -------------------
form.addEventListener("submit", async e => {
  e.preventDefault();

  const formData = new FormData();
  formData.append("name", nameInput.value);
  formData.append("email", emailInput.value);
  formData.append("userId", userId);

  for (let i = 0; i < filesInput.files.length; i++) {
    formData.append("files", filesInput.files[i]);
  }

  try {
    const res = await fetch("http://localhost:5000/api/user", {
      method: "POST",
      body: formData
    });
    const data = await res.json();
    alert(data.message);
    filesInput.value = "";
    loadUserData();
  } catch (err) {
    console.error("Error uploading data:", err);
    alert("❌ Error uploading data");
  }
});

// ------------------- Delete a file -------------------
async function deleteFile(filename) {
  if (!confirm("Are you sure you want to delete this file?")) return;

  try {
    const res = await fetch(`http://localhost:5000/api/user/file/${filename}?userId=${userId}`, {
      method: "DELETE"
    });
    const data = await res.json();
    alert(data.message);
    loadUserData();
  } catch (err) {
    console.error("Error deleting file:", err);
    alert("❌ Error deleting file");
  }
}

// ------------------- Initial load -------------------
loadUserData();