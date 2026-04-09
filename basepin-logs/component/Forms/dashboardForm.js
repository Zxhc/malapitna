function previewImage(input, previewId) {
    const preview = document.getElementById(previewId);
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = (e) => {
            preview.innerHTML = `<img src="${e.target.result}" style="max-width:100%;">`;
        };
        reader.readAsDataURL(input.files[0]);
    }
}

function calculateTotals() {
    // Kinukuha lahat ng checked radio buttons na may "_status"
    const allRadios = document.querySelectorAll('input[type="radio"][name*="_status"]:checked');
    let totalOk = 0;
    let totalNg = 0;

    allRadios.forEach((radio) => {
        const val = radio.value.toUpperCase();
        if (val === "OK") totalOk++;
        else if (val === "NG") totalNg++;
    });

    const okField = document.getElementById("total-ok");
    const ngField = document.getElementById("total-ng");

    if (okField) okField.value = totalOk;
    if (ngField) ngField.value = totalNg;
}

function openInspectionModal() {
    const modal = document.querySelector(".modal-container");
    if (modal) {
        modal.style.display = "block";
        document.body.style.overflow = "hidden";
    }
}

function closeInspectionModal() {
    const modal = document.getElementById("mainModalContainer");
    modal.style.display = "none";
    document.body.style.overflow = "auto";
    document.getElementById("form").reset();
    document.getElementById("dynamic-terminals-container").innerHTML = "";
    document.getElementById("dynamic-replacement-container").innerHTML = "";
}

function openViewModal(id) {
    const modal = document.getElementById("mainModalContainer");
    const termContainer = document.getElementById("dynamic-terminals-container");
    const repContainer = document.getElementById("dynamic-replacement-container");
    
    // Initial UI State
    termContainer.innerHTML = "<h3 style='text-align:center;'>Loading data...</h3>";
    modal.style.display = "flex";
    document.body.style.overflow = "hidden";

    fetch(`../../include/logFunction.php?fetch_id=${id}`)
        .then(response => response.json())
        .then(res => {
            if (res.status === 'success' && res.data) {
                const data = res.data;

                // --- 1. Header Information ---
                document.getElementById('section').value = data.section || '';
                document.getElementById('control-number').value = data.control_number || '';
                document.getElementById('technician').value = data.technician_name || '';
                document.getElementById('item_key').value = data.item_key || '';
                document.getElementById('customer').value = data.customer || '';
                document.getElementById('date').value = data.date_of_verification || '';

                if (data.quarter) {
                    const qEl = document.getElementById(data.quarter.toLowerCase());
                    if (qEl) qEl.checked = true;
                }

                // --- 2. Terminals Inspection Cards ---
                const terminals = data.terminals || [];
                document.getElementById('terminal_qty').value = terminals.length;
                
                termContainer.innerHTML = ""; // Clear loading text
                generateRows(); // I-trigger ang existing function para magawa ang HTML structure

                terminals.forEach((term, index) => {
                    const i = index + 1;
                    
                    // FIXED: Gamitin ang 'row_no' para lumabas ang "CN-1"
                    const noField = document.getElementById(`no_${i}`);
                    if (noField) noField.value = term.row_no || ''; 

                    const partNoField = document.getElementById(`terminal_part_no_${i}`);
                    if (partNoField) partNoField.value = term.terminal_part_no || '';

                    // Status Mapping (OK/NG Radio Buttons)
                    const conditions = [
                        { key: 'deformation', short: 'def' },
                        { key: 'corrosion', short: 'corr' },
                        { key: 'crack', short: 'crack' },
                        { key: 'foreign_material', short: 'mat' },
                        { key: 'alignment', short: 'align' }
                    ];

                    conditions.forEach(cond => {
                        const status = term[cond.key + '_status']; // 'ok' or 'ng'
                        // Hanapin ang radio button base sa format na: type_status_row (e.g., def_ok_1)
                        const rb = document.getElementById(`${cond.short}_${status}_${i}`);
                        if (rb) rb.checked = true;

                        // Remarks mapping
                        const remInput = document.getElementsByName(cond.key + '_remarks[]')[index];
                        if (remInput) remInput.value = term[cond.key + '_remarks'] || '';
                    });

                    // Image Previews
                    const imgPath = "../../src/uploads/";
                    if (term.photo_before_path) {
                        document.getElementById(`preview_before_${i}`).innerHTML = 
                            `<img src="${imgPath}${term.photo_before_path}" style="width:100px; border:1px solid #ccc; border-radius:4px;">`;
                    }
                    if (term.photo_after_path) {
                        document.getElementById(`preview_after_${i}`).innerHTML = 
                            `<img src="${imgPath}${term.photo_after_path}" style="width:100px; border:1px solid #ccc; border-radius:4px;">`;
                    }
                });

                // --- 3. Replacement Details ---
                const replacements = data.replacements || [];
                const repYes = document.getElementById('replacement_yes');
                const repNo = document.getElementById('replacement_no');

                if (replacements.length > 0) {
                    if (repYes) repYes.checked = true;
                    document.getElementById('replacement_qty').value = replacements.length;
                    
                    repContainer.innerHTML = ""; 
                    generateReplacementRows(); // I-trigger ang paggawa ng replacement rows

                    replacements.forEach((rep, index) => {
                        const rIdx = index;
                        // Mapping gamit ang name[] arrays
                        if (document.getElementsByName('reason_replacement[]')[rIdx])
                            document.getElementsByName('reason_replacement[]')[rIdx].value = rep.reason_replacement || '';
                        
                        if (document.getElementsByName('date_replaced[]')[rIdx])
                            document.getElementsByName('date_replaced[]')[rIdx].value = rep.date_replaced || '';
                        
                        if (document.getElementsByName('replacement_technician[]')[rIdx])
                            document.getElementsByName('replacement_technician[]')[rIdx].value = rep.replacement_technician || '';
                        
                        if (document.getElementsByName('change_point_no[]')[rIdx])
                            document.getElementsByName('change_point_no[]')[rIdx].value = rep.change_point_no || '';

                        // Bagong field para sa Replacement Terminal Part No
                        if (document.getElementsByName('replacement_terminal_replace_no[]')[rIdx])
                            document.getElementsByName('replacement_terminal_replace_no[]')[rIdx].value = rep.replacement_terminal_replace_no || '';
                    });
                    setTimeout(() => {
                    calculateTotals();
                }, 100)
                } else {
                    if (repNo) repNo.checked = true;
                    document.getElementById('replacement_qty').value = 0;
                    repContainer.innerHTML = "";
                }
            } else {
                alert("Error: " + (res.msg || "Could not fetch data."));
            }
        })
        .catch(err => {
            console.error("Fetch Error:", err);
            termContainer.innerHTML = "<h3 style='color:red;'>Failed to load data.</h3>";
        });
}


function openZoom(src, text) {
    const zm = document.getElementById("imageZoomModal");
    document.getElementById("imgFullView").src = src;
    document.getElementById("caption").innerText = text;
    zm.style.display = "flex";
}

function closeZoom() {
    document.getElementById("imageZoomModal").style.display = "none";
}

function closeInspectionModal() {
    document.getElementById("mainModalContainer").style.display = "none";
    document.body.style.overflow = "auto";
}
function viewFullImage(src, title) {
    const zoomModal = document.getElementById("imageZoomModal");
    const fullImg = document.getElementById("imgFullView");
    const caption = document.getElementById("caption");

    fullImg.src = src;
    caption.innerText = title;
    zoomModal.style.display = "flex";
}

function closeZoom() {
    document.getElementById("imageZoomModal").style.display = "none";
}
// Event Listeners
document.addEventListener("DOMContentLoaded", function () {
    document.addEventListener("change", function (e) {
        if (e.target.name && e.target.name.includes("_status")) {
            calculateTotals();
        }
        if (e.target.name === 'replacement_required') {
            if (typeof toggleSubForm === "function") toggleSubForm();
        }
    });

    const exitBtn = document.getElementById("exit");
    if (exitBtn) {
        exitBtn.addEventListener("click", (e) => {
            e.preventDefault();
            closeInspectionModal();
        });
    }

    window.addEventListener("click", (event) => {
        const modal = document.querySelector(".modal-container");
        const zoomModal = document.getElementById("imageZoomModal");
        if (event.target === modal) closeInspectionModal();
        if (event.target === zoomModal) closeZoom();
    });
});