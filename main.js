(async function() {
    let employees = [];
    try {
        const res = await fetch("system.json");
        employees = await res.json();
    } catch (e) {
        console.error("Could not load system.json", e);
    }

    let selectedId = employees.length > 0 ? employees[0].id : -1;

    const list = document.querySelector(".emp-list-items");
    const info = document.querySelector(".emp-detail-info");
    const modal = document.querySelector(".modal");
    const editModal = document.querySelector(".edit-modal");
    const form = document.querySelector(".emp-form:not(.edit-form)");
    const editForm = document.querySelector(".edit-form");
    const search = document.getElementById("searchInput");
    const sort = document.getElementById("sortSelect");
    const totalEl = document.getElementById("totalEmployees");
    const avgEl = document.getElementById("avgSalary");

    const toast = (msg, type = 'success') => {
        const t = document.createElement("div");
        t.className = `toast ${type}`;
        t.innerHTML = `<span class="toast-icon">${type === 'success' ? '✔️' : type === 'warning' ? '⚠️' : '❌'}</span> <span>${msg}</span>`;
        const container = document.getElementById("toastContainer");
        if (container) {
            container.append(t);
            setTimeout(() => t.classList.add("hiding"), 2500);
            setTimeout(() => t.remove(), 3000); 
        }
    };

    const updateStats = () => {
        if (!totalEl || !avgEl) return;
        totalEl.textContent = employees.length;
        const totalSalary = employees.reduce((s, e) => s + (Number(e.salary) || 0), 0);
        const avg = employees.length ? Math.round(totalSalary / employees.length) : 0;
        avgEl.textContent = `KSh ${avg.toLocaleString()}`;
    };

    const render = () => {
        if (!list || !info) return;
        let filtered = [...employees];
        const q = search?.value.toLowerCase() || '';
        
        if (q) {
            filtered = filtered.filter(e => 
                (e.firstName && e.firstName.toLowerCase().includes(q)) || 
                (e.lastName && e.lastName.toLowerCase().includes(q)) || 
                (e.email && e.email.toLowerCase().includes(q))
            );
        }

        const s = sort?.value || 'name';
        filtered.sort((a, b) => {
            if (s === 'name') return (a.firstName || '').localeCompare(b.firstName || '');
            if (s === 'nameDesc') return (b.firstName || '').localeCompare(a.firstName || '');
            if (s === 'salary') return (Number(a.salary) || 0) - (Number(b.salary) || 0);
            if (s === 'salaryDesc') return (Number(b.salary) || 0) - (Number(a.salary) || 0);
            if (s === 'age') return (Number(a.age) || 0) - (Number(b.age) || 0);
            if (s === 'ageDesc') return (Number(b.age) || 0) - (Number(a.age) || 0);
            return 0;
        });

        if (!filtered.find(e => e.id === selectedId) && filtered.length > 0) {
            selectedId = filtered[0].id;
        }

        list.innerHTML = filtered.length ? filtered.map(e => `
        <span class="emp-item ${e.id === selectedId ? 'selected' : ''}" id="${e.id}">
            <span>${e.firstName || ''} ${e.lastName || ''}</span>
            <span>
                <i class="emp-edit" title="Edit">✏️</i>
                <i class="emp-delete" title="Delete">🗑️</i>
            </span>
        </span>`).join('') : '<div class="no-results">No results</div>';

        const emp = employees.find(e => e.id === selectedId);
        info.innerHTML = emp ? `
        <img src="${emp.imageUrl || 'https://i.pravatar.cc/150'}" alt="profile" />
        <span class="emp-detail-heading">${emp.firstName || ''} ${emp.lastName || ''}</span>
        <span class="salary">KSh ${(Number(emp.salary) || 0).toLocaleString()}</span>
        <span>📧 ${emp.email || 'N/A'}</span>
        <span>📞 ${emp.contactNumber || 'N/A'}</span>
        <span>📍 ${emp.address || 'N/A'}</span>
        <span>🎂 ${emp.dob || 'N/A'} (${emp.age || 'N/A'} yrs)</span>
        <div class="emp-detail-actions">
            <button class="edit-detail-btn" onclick="openEdit(${emp.id})">Edit</button>
            <button class="delete-detail-btn" onclick="delEmp(${emp.id})">Delete</button>
        </div>` : '<div class="empty-state">Select employee</div>';
    };

    const addBtn = document.querySelector(".add-btn");
    if (addBtn && modal) {
        addBtn.onclick = () => modal.style.display = "flex";
    }

    const cancelBtns = document.querySelectorAll(".cancel-btn, .edit-cancel");
    cancelBtns.forEach(btn => {
        btn.onclick = () => { 
            if (modal) modal.style.display = "none"; 
            if (editModal) editModal.style.display = "none"; 
            if (form) form.reset(); 
            if (editForm) editForm.reset(); 
        };
    });

    if (modal) {
        modal.onclick = e => { 
            if (e.target === modal) { 
                modal.style.display = "none"; 
                if (form) form.reset(); 
            } 
        };
    }

    if (editModal) {
        editModal.onclick = e => { 
            if (e.target === editModal) { 
                editModal.style.display = "none"; 
                if (editForm) editForm.reset(); 
            } 
        };
    }

    const calculateAge = (dobString) => {
        if (!dobString) return 0;
        const dobDate = new Date(dobString);
        if (isNaN(dobDate.getTime())) return 0;
        
        const diffMs = Date.now() - dobDate.getTime();
        const ageDate = new Date(diffMs); 
        return Math.abs(ageDate.getUTCFullYear() - 1970);
    };

    if (form) {
        form.onsubmit = e => {
            e.preventDefault();
            const f = new FormData(form);
            const dob = f.get('dob');
            const newId = employees.length > 0 ? Math.max(...employees.map(e => e.id)) + 1 : 1000;
            
            const emp = { 
                id: newId, 
                firstName: f.get('firstName'),
                lastName: f.get('lastName'),
                email: f.get('email'),
                contactNumber: f.get('contactNumber'),
                salary: Number(f.get('salary')),
                address: f.get('address'),
                dob: dob,
                age: calculateAge(dob), 
                imageUrl: f.get('imageUrl') || `https://i.pravatar.cc/150?img=${Math.floor(Math.random()*70)}` 
            };
            employees.push(emp);
            selectedId = newId;
            render(); 
            updateStats(); 
            toast(`${emp.firstName} added!`, 'success');
            modal.style.display = "none"; 
            form.reset();
        };
    }

    window.openEdit = id => {
        const e = employees.find(x => x.id === id);
        if (!e || !editForm) return;

        editForm.editId.value = e.id;
        editForm.editFirstName.value = e.firstName || '';
        editForm.editLastName.value = e.lastName || '';
        if (editForm.editImageUrl) editForm.editImageUrl.value = e.imageUrl || '';
        editForm.editEmail.value = e.email || '';
        editForm.editContactNumber.value = e.contactNumber || '';
        editForm.editSalary.value = e.salary || '';
        editForm.editAddress.value = e.address || '';
        
        let formattedDob = e.dob || '';
        if (formattedDob.includes('/')) {
            const parts = formattedDob.split('/');
            if (parts.length === 3) {
                formattedDob = `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
            }
        }
        editForm.editDob.value = formattedDob;
        
        if (editModal) editModal.style.display = "flex";
    };

    if (editForm) {
        editForm.onsubmit = e => {
            e.preventDefault();
            const f = new FormData(editForm);
            const editId = Number(f.get("editId"));
            const i = employees.findIndex(x => x.id === editId);
            
            if (i > -1) {
                const dob = f.get('editDob');
                employees[i] = { 
                    ...employees[i], 
                    firstName: f.get("editFirstName"), 
                    lastName: f.get("editLastName"), 
                    email: f.get("editEmail"), 
                    contactNumber: f.get("editContactNumber"), 
                    salary: Number(f.get("editSalary")), 
                    address: f.get("editAddress"), 
                    dob: dob, 
                    age: calculateAge(dob),
                    imageUrl: f.get("editImageUrl") || employees[i].imageUrl
                };
                
                selectedId = editId;
                render(); 
                updateStats(); 
                toast("Updated!", "success");
                if (editModal) editModal.style.display = "none"; 
                editForm.reset();
            }
        };
    }

    window.delEmp = id => {
        if (!confirm("Delete this employee?")) return;
        employees = employees.filter(e => e.id !== id);
        if (selectedId === id) {
            selectedId = employees.length > 0 ? employees[0].id : -1;
        }
        render(); 
        updateStats(); 
        toast("Deleted", "warning");
    };

    if (list) {
        list.onclick = e => {
            const item = e.target.closest(".emp-item");
            if (!item) return;

            const id = Number(item.id);

            if (e.target.closest(".emp-delete")) { 
                delEmp(id); 
                return; 
            }
            if (e.target.closest(".emp-edit")) { 
                openEdit(id); 
                return; 
            }
            
            if (selectedId !== id) {
                selectedId = id; 
                render(); 
            }
        };
    }

    if (search) search.oninput = render;
    if (sort) sort.onchange = render;

    render(); 
    updateStats();
})();