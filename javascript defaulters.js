import { db } from './firebase-config.js';
import { collection, getDocs, doc, deleteDoc, setDoc } from "https://www.gstatic.com/firebasejs/9.6.1/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', async () => {
    // Get grade from URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const grade = urlParams.get('grade');

    if (!grade) {
        console.error('No grade parameter found in URL');
        return;
    }

    // Firestore collection references
    const studentsCollection = collection(db, "grades", grade, "students");
    const defaultersCollection = collection(db, "grades", grade, "defaulters");

    // Helper function for Firestore
    async function getCollection(collectionRef) {
        const snapshot = await getDocs(collectionRef);
        const data = [];
        snapshot.forEach(doc => {
            data.push({ id: doc.id, ...doc.data() });
        });
        return data;
    }

    async function updateDefaultersTable() {
        const defaultersTableBody = document.getElementById('defaultersTableBody');
        const defaulters = await getCollection(defaultersCollection);

        defaultersTableBody.innerHTML = defaulters.map((defaulter, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${defaulter.studentNumber}</td>
                <td>${defaulter.name}</td>
                <td>
                    <div class="months-list">
                        ${defaulter.months.map(month => `
                            <span class="month-tag">${getMonthName(month)}</span>
                        `).join('')}
                    </div>
                </td>
                <td>
                    <button class="remove-defaulter" data-id="${defaulter.id}">
                        <i class="fas fa-trash"></i>
                        حذف
                    </button>
                </td>
            </tr>
        `).join('');

        // Add event listeners for remove buttons
        document.querySelectorAll('.remove-defaulter').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const defaulterId = e.target.closest('.remove-defaulter').dataset.id;
                await removeDefaulter(defaulterId);
                updateDefaultersTable();
            });
        });
    }

    async function removeDefaulter(defaulterId) {
        await deleteDoc(doc(defaultersCollection, defaulterId));

        Toastify({
            text: "تم حذف الطالب من قائمة الممتنعين",
            duration: 3000,
            gravity: "top",
            position: 'right',
            backgroundColor: "#dc3545"
        }).showToast();
    }

    function getMonthName(month) {
        const months = {
            'august': 'أغسطس',
            'september': 'سبتمبر',
            'october': 'أكتوبر',
            'november': 'نوفمبر',
            'december': 'ديسمبر',
            'january': 'يناير',
            'february': 'فبراير',
            'march': 'مارس',
            'april': 'أبريل',
            'may': 'مايو',
            'june': 'يونيو'
        };
        return months[month] || month;
    }

    async function checkDefaulters() {
        const today = new Date();
        const currentDay = today.getDate();
        const currentMonth = today.getMonth();

        // Only check on the 3rd of each month
        if (currentDay === 3) {
            const students = await getCollection(studentsCollection);
            const defaulters = await getCollection(defaultersCollection);

            const monthNames = ['january', 'february', 'march', 'april', 'may', 'june',
                              'july', 'august', 'september', 'october', 'november', 'december'];

            const currentMonthName = monthNames[currentMonth];

            students.forEach(async (student, index) => {
                if (student.name && !student.payments[currentMonthName]) {
                    // Check if student is already in defaulters
                    const existingDefaulter = defaulters.find(d => d.studentNumber === (index + 1));

                    if (existingDefaulter) {
                        if (!existingDefaulter.months.includes(currentMonthName)) {
                            existingDefaulter.months.push(currentMonthName);
                            await setDoc(doc(defaultersCollection, existingDefaulter.id), existingDefaulter);
                        }
                    } else {
                        const newDefaulter = {
                            studentNumber: index + 1,
                            name: student.name,
                            months: [currentMonthName]
                        };
                        const docRef = doc(defaultersCollection);
                        await setDoc(docRef, newDefaulter);
                    }
                }
            });
        }
    }

    // Initialize table
    updateDefaultersTable();

    // Check for defaulters on page load
    checkDefaulters();
});
