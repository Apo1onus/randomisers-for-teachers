// Основные переменные приложения
let currentUser = null;
let currentClass = null;
let students = [];
let selectedStudents = [];
let absentStudents = [];
let allowRepeat = false;
let showNextTwo = true;

// Конфигурация Firebase
const firebaseConfig = {
    apiKey: "AIzaSyD8prvb_sfefbz1d7o9bFpacEHF1gRwd6o",
    authDomain: "teacher-randomizer.firebaseapp.com",
    projectId: "teacher-randomizer",
    storageBucket: "teacher-randomizer.firebasestorage.app",
    messagingSenderId: "678227249552",
    appId: "1:678227249552:web:1fb1e257be9929c778cb15",
    measurementId: "G-N7LTG5DSGR"
};

// Firebase переменные
let auth = null;
let db = null;

// Инициализация Firebase при загрузке страницы
document.addEventListener('DOMContentLoaded', function() {
    console.log('📱 DOM загружен, начинаем инициализацию...');
    
    try {
        // Проверяем доступность Firebase
        if (typeof firebase === 'undefined') {
            console.error('❌ Firebase SDK не загружен');
            initApp();
            return;
        }
        
        console.log('✅ Firebase SDK доступен');
        
        // Инициализируем Firebase
        firebase.initializeApp(firebaseConfig);
        auth = firebase.auth();
        db = firebase.firestore();
        
        console.log('✅ Firebase успешно инициализирован');
        
        // Запускаем приложение
        initApp();
        
    } catch (error) {
        console.error('❌ Ошибка инициализации Firebase:', error);
        initApp();
    }
});

// DOM элементы
let loginBtn, logoutBtn, userEmail, authModal, classModal, createClassBtn, createClassBtnInAccount;
let saveClassBtn, myClassesSection, createClassSection, randomizerSection, savedClasses;
let startRandomBtn, backToClassesBtn, allowRepeatCheckbox, showNextTwoCheckbox;
let absentList, selectedStudent, nextStudent1, nextStudent2, selectedHistory;
let currentClassName, notification;

// Хранилище
const sessionStorageKey = 'teacherRandomizerSessionData';
const localStorageUserKey = 'teacherRandomizerFirebaseUser';

// Функции для работы с уведомлениями
function showNotification(message, type = 'info') {
    if (!notification) return;
    
    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.classList.remove('hidden');
    
    setTimeout(() => {
        notification.classList.add('hidden');
    }, 4000);
}

// Функции для работы с модальными окнами
function openModal(modal) {
    modal.classList.remove('hidden');
}

function closeModal(modal) {
    modal.classList.add('hidden');
}

// Функция открытия модального окна создания класса
function openCreateClassModal() {
    document.getElementById('className').value = '';
    document.getElementById('studentsList').value = '';
    openModal(classModal);
}

// Автоматический вход в гостевой режим
function startAsGuest() {
    currentUser = { 
        email: 'Гость', 
        uid: 'guest-' + Date.now(),
        isGuest: true 
    };
    
    updateAuthUI();
    showNotification('Вы работаете в гостевом режиме', 'info');
    openCreateClassModal();
}

// Вход в аккаунт
async function handleSignIn() {
    const email = document.getElementById('emailInput').value;
    const password = document.getElementById('passwordInput').value;
    
    if (!email || !password) {
        showNotification('Заполните все поля', 'error');
        return;
    }
    
    try {
        showNotification('Вход...', 'info');
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        console.log('✅ Вход успешен:', userCredential.user.email);
        
        showNotification('Вход выполнен', 'success');
        closeModal(authModal);
        document.getElementById('emailInput').value = '';
        document.getElementById('passwordInput').value = '';
        
    } catch (error) {
        console.error('❌ Ошибка входа:', error);
        showNotification('Ошибка входа: ' + error.message, 'error');
    }
}

// Регистрация нового аккаунта
async function handleSignUp() {
    const email = document.getElementById('emailInput').value;
    const password = document.getElementById('passwordInput').value;
    
    if (!email || !password) {
        showNotification('Заполните все поля', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('Пароль должен содержать не менее 6 символов', 'error');
        return;
    }
    
    try {
        showNotification('Регистрация...', 'info');
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        console.log('✅ Регистрация успешна:', userCredential.user.email);
        
        showNotification('Регистрация успешна!', 'success');
        currentUser = userCredential.user;
        updateAuthUI();
        
        closeModal(authModal);
        document.getElementById('emailInput').value = '';
        document.getElementById('passwordInput').value = '';
        
    } catch (error) {
        console.error('❌ Ошибка регистрации:', error);
        showNotification('Ошибка регистрации: ' + error.message, 'error');
    }
}

// Работа без авторизации
function handleContinueWithoutAuth() {
    sessionStorage.removeItem(sessionStorageKey);
    
    currentUser = { 
        email: 'Гость', 
        uid: 'guest-' + Date.now(),
        isGuest: true 
    };
    
    updateAuthUI();
    showNotification('Гостевой режим активирован', 'info');
    closeModal(authModal);
    document.getElementById('emailInput').value = '';
    document.getElementById('passwordInput').value = '';
}

// Выход из аккаунта
async function handleLogout() {
    try {
        if (currentUser?.isGuest) {
            sessionStorage.removeItem(sessionStorageKey);
            console.log('✅ Гость вышел');
            showNotification('Вы вышли из гостевого режима', 'info');
        } else if (currentUser && auth) {
            await auth.signOut();
            localStorage.removeItem(localStorageUserKey);
            console.log('✅ Пользователь вышел из Firebase');
            showNotification('Вы вышли из системы', 'info');
        }
        
        currentUser = null;
        updateAuthUI();
        
    } catch (error) {
        console.error('❌ Ошибка выхода:', error);
        showNotification('Ошибка выхода', 'error');
    }
}

// Обновление интерфейса авторизации
function updateAuthUI() {
    const firebaseUser = auth?.currentUser;
    
    if (firebaseUser || currentUser) {
        const user = firebaseUser || currentUser;
        
        loginBtn.classList.add('hidden');
        logoutBtn.classList.remove('hidden');
        userEmail.textContent = user.email;
        myClassesSection.classList.remove('hidden');
        createClassSection.classList.add('hidden');
        
        // Загружаем классы с небольшой задержкой
        setTimeout(() => loadSavedClasses(), 100);
        
    } else {
        loginBtn.classList.remove('hidden');
        logoutBtn.classList.add('hidden');
        userEmail.textContent = '';
        myClassesSection.classList.add('hidden');
        createClassSection.classList.remove('hidden');
    }
}

// Загрузка сохраненных классов пользователя
async function loadSavedClasses() {
    if (!savedClasses) {
        console.log('❌ savedClasses элемент не найден');
        return;
    }
    
    savedClasses.innerHTML = '<p class="no-classes">Загрузка...</p>';
    
    try {
        let classes = [];
        const userId = auth?.currentUser?.uid || currentUser?.uid;
        
        console.log('📂 Загрузка классов для userId:', userId);
        
        if (!userId) {
            savedClasses.innerHTML = '<p class="no-classes">Войдите в систему</p>';
            return;
        }
        
        if (db && userId && !userId.startsWith('guest-')) {
            // Загрузка из Firebase
            console.log('🔥 Загрузка из Firebase...');
            
            try {
                // Сначала пробуем с индексом
                const querySnapshot = await db.collection('classes')
                    .where('userId', '==', userId)
                    .orderBy('createdAt', 'desc')
                    .get();
                
                console.log(`📊 Найдено классов:`, querySnapshot.size);
                
                querySnapshot.forEach(doc => {
                    const data = doc.data();
                    classes.push({ 
                        id: doc.id, 
                        name: data.name || 'Без названия',
                        students: data.students || [],
                        createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
                        userId: data.userId
                    });
                });
                
                console.log('✅ Firebase загрузка успешна');
                
            } catch (firestoreError) {
                console.warn('⚠️ Ошибка Firestore, пробуем без сортировки:', firestoreError);
                
                // Пробуем без сортировки
                try {
                    const querySnapshot = await db.collection('classes')
                        .where('userId', '==', userId)
                        .get();
                    
                    querySnapshot.forEach(doc => {
                        const data = doc.data();
                        classes.push({ 
                            id: doc.id, 
                            name: data.name || 'Без названия',
                            students: data.students || [],
                            createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
                            userId: data.userId
                        });
                    });
                    
                    // Сортируем на клиенте
                    classes.sort((a, b) => b.createdAt - a.createdAt);
                    
                } catch (secondError) {
                    console.error('❌ Вторая ошибка Firestore:', secondError);
                    showNotification('Ошибка загрузки классов', 'error');
                    savedClasses.innerHTML = '<p class="no-classes">Ошибка загрузки</p>';
                    return;
                }
            }
            
        } else if (userId && userId.startsWith('guest-')) {
            // Загрузка из sessionStorage для гостей
            console.log('💾 Загрузка из sessionStorage...');
            const sessionData = sessionStorage.getItem(sessionStorageKey);
            if (sessionData) {
                try {
                    const parsedData = JSON.parse(sessionData);
                    classes = (parsedData.classes || [])
                        .filter(c => c.userId === userId)
                        .map(c => ({
                            ...c,
                            createdAt: new Date(c.createdAt || Date.now())
                        }))
                        .sort((a, b) => b.createdAt - a.createdAt);
                } catch (e) {
                    console.error('❌ Ошибка парсинга sessionStorage:', e);
                }
            }
            console.log('✅ SessionStorage загрузка успешна');
        }
        
        // Отображаем результат
        if (classes.length === 0) {
            savedClasses.innerHTML = '<p class="no-classes">У вас пока нет сохраненных классов</p>';
            return;
        }
        
        savedClasses.innerHTML = '';
        
        classes.forEach(cls => {
            const classCard = document.createElement('div');
            classCard.className = 'class-card';
            
            const createdAt = cls.createdAt ? new Date(cls.createdAt) : new Date();
            const formattedDate = createdAt.toLocaleDateString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
            
            classCard.innerHTML = `
                <button class="delete-btn" data-id="${cls.id}">
                    <i class="fas fa-trash"></i>
                </button>
                <h3>${cls.name}</h3>
                <p>Учеников: ${cls.students.length}</p>
                <p>Создан: ${formattedDate}</p>
            `;
            
            classCard.addEventListener('click', (e) => {
                if (!e.target.closest('.delete-btn')) {
                    openClass(cls);
                }
            });
            
            const deleteBtn = classCard.querySelector('.delete-btn');
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteClass(cls.id);
            });
            
            savedClasses.appendChild(classCard);
        });
        
        console.log(`🎉 Отображено классов: ${classes.length}`);
        
    } catch (error) {
        console.error('❌ Общая ошибка загрузки:', error);
        showNotification('Ошибка загрузки классов', 'error');
        savedClasses.innerHTML = '<p class="no-classes">Ошибка загрузки</p>';
    }
}

// Удаление класса
async function deleteClass(classId) {
    if (!confirm('Удалить этот класс?')) return;
    
    try {
        const userId = auth?.currentUser?.uid || currentUser?.uid;
        
        if (db && userId && !userId.startsWith('guest-')) {
            await db.collection('classes').doc(classId).delete();
            console.log('✅ Класс удален из Firebase');
        } else if (userId && userId.startsWith('guest-')) {
            const sessionData = sessionStorage.getItem(sessionStorageKey);
            if (sessionData) {
                const parsedData = JSON.parse(sessionData);
                parsedData.classes = (parsedData.classes || []).filter(c => c.id !== classId);
                sessionStorage.setItem(sessionStorageKey, JSON.stringify(parsedData));
            }
            console.log('✅ Класс удален из sessionStorage');
        }
        
        showNotification('Класс удален', 'success');
        loadSavedClasses();
        
    } catch (error) {
        console.error('❌ Ошибка удаления:', error);
        showNotification('Ошибка удаления', 'error');
    }
}

// Сохранение класса
async function saveClass() {
    const className = document.getElementById('className').value.trim();
    const studentsText = document.getElementById('studentsList').value.trim();
    
    if (!className) {
        showNotification('Введите название класса', 'error');
        return;
    }
    
    if (!studentsText) {
        showNotification('Введите список учеников', 'error');
        return;
    }
    
    const studentsArray = studentsText
        .split('\n')
        .map(s => s.trim())
        .filter(s => s.length > 0);
    
    if (studentsArray.length === 0) {
        showNotification('Добавьте хотя бы одного ученика', 'error');
        return;
    }
    
    const userId = auth?.currentUser?.uid || currentUser?.uid;
    const userEmail = auth?.currentUser?.email || currentUser?.email;
    
    if (!userId) {
        showNotification('Ошибка: пользователь не определен', 'error');
        return;
    }
    
    const classData = {
        name: className,
        students: studentsArray,
        createdAt: new Date().toISOString(),
        userId: userId,
        userEmail: userEmail || 'unknown'
    };
    
    try {
        let classId;
        
        if (db && userId && !userId.startsWith('guest-')) {
            const firestoreClassData = {
                ...classData,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            const docRef = await db.collection('classes').add(firestoreClassData);
            classId = docRef.id;
            console.log('✅ Класс сохранен в Firebase');
            
        } else if (userId.startsWith('guest-')) {
            classId = 'class_' + Date.now();
            classData.id = classId;
            
            const sessionData = sessionStorage.getItem(sessionStorageKey);
            if (sessionData) {
                const parsedData = JSON.parse(sessionData);
                parsedData.classes = parsedData.classes || [];
                parsedData.classes.push(classData);
                sessionStorage.setItem(sessionStorageKey, JSON.stringify(parsedData));
            } else {
                sessionStorage.setItem(sessionStorageKey, JSON.stringify({
                    classes: [classData]
                }));
            }
            console.log('✅ Класс сохранен в sessionStorage');
        }
        
        showNotification('Класс успешно создан', 'success');
        closeModal(classModal);
        loadSavedClasses();
        openClass({ id: classId, ...classData });
        
    } catch (error) {
        console.error('❌ Ошибка сохранения:', error);
        showNotification('Ошибка сохранения: ' + error.message, 'error');
    }
}

// Открытие класса для рандомизации
function openClass(classData) {
    currentClass = classData;
    students = [...classData.students];
    selectedStudents = [];
    absentStudents = [];
    allowRepeat = false;
    showNextTwo = true;
    
    allowRepeatCheckbox.checked = allowRepeat;
    showNextTwoCheckbox.checked = showNextTwo;
    
    currentClassName.textContent = classData.name;
    createClassSection.classList.add('hidden');
    randomizerSection.classList.remove('hidden');
    myClassesSection.classList.add('hidden');
    
    updateAbsentList();
    resetRandomizerUI();
}

// Обновление списка отсутствующих
function updateAbsentList() {
    if (!absentList) return;
    
    absentList.innerHTML = '';
    
    students.forEach((student, index) => {
        const item = document.createElement('div');
        item.className = 'absent-item';
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.id = `student-${index}`;
        checkbox.checked = absentStudents.includes(student);
        checkbox.addEventListener('change', () => {
            if (checkbox.checked) {
                if (!absentStudents.includes(student)) {
                    absentStudents.push(student);
                }
            } else {
                absentStudents = absentStudents.filter(s => s !== student);
            }
        });
        
        const label = document.createElement('label');
        label.htmlFor = `student-${index}`;
        label.textContent = student;
        
        item.appendChild(checkbox);
        item.appendChild(label);
        absentList.appendChild(item);
    });
}

// Сброс интерфейса рандомайзера
function resetRandomizerUI() {
    if (!selectedStudent || !nextStudent1 || !nextStudent2 || !selectedHistory) return;
    
    selectedStudent.textContent = 'Ожидание выбора...';
    nextStudent1.textContent = '...';
    nextStudent2.textContent = '...';
    selectedHistory.innerHTML = '';
}

// Запуск рандомайзера
function startRandomizer() {
    allowRepeat = allowRepeatCheckbox.checked;
    showNextTwo = showNextTwoCheckbox.checked;
    
    const availableStudents = students.filter(student => !absentStudents.includes(student));
    
    if (availableStudents.length === 0) {
        showNotification('Нет доступных учеников', 'error');
        return;
    }
    
    let candidates = availableStudents;
    if (!allowRepeat && selectedStudents.length > 0) {
        candidates = availableStudents.filter(student => !selectedStudents.includes(student));
        
        if (candidates.length === 0) {
            showNotification('Все ученики уже выбраны', 'info');
            return;
        }
    }
    
    const randomIndex = Math.floor(Math.random() * candidates.length);
    const selected = candidates[randomIndex];
    selectedStudents.push(selected);
    selectedStudent.textContent = selected;
    
    let nextIndex1 = -1, nextIndex2 = -1;
    
    if (showNextTwo) {
        const currentIndex = students.indexOf(selected);
        
        for (let i = 1; i <= students.length; i++) {
            const nextIndex = (currentIndex + i) % students.length;
            const nextStudent = students[nextIndex];
            
            if (!absentStudents.includes(nextStudent) && 
                (allowRepeat || !selectedStudents.includes(nextStudent))) {
                if (nextIndex1 === -1) {
                    nextIndex1 = nextIndex;
                } else if (nextIndex2 === -1) {
                    nextIndex2 = nextIndex;
                    break;
                }
            }
        }
    }
    
    nextStudent1.textContent = nextIndex1 !== -1 ? students[nextIndex1] : 'нет доступных';
    nextStudent2.textContent = nextIndex2 !== -1 ? students[nextIndex2] : 'нет доступных';
    updateHistory();
    showNotification(`Выбран: ${selected}`, 'success');
}

// Обновление истории выбранных учеников
function updateHistory() {
    if (!selectedHistory) return;
    
    selectedHistory.innerHTML = '';
    
    selectedStudents.forEach((student, index) => {
        const item = document.createElement('div');
        item.className = 'history-item';
        item.textContent = `${index + 1}. ${student}`;
        selectedHistory.appendChild(item);
    });
}

function goBackToClasses() {
    randomizerSection.classList.add('hidden');
    myClassesSection.classList.remove('hidden');
}

// Инициализация приложения
function initApp() {
    console.log('🚀 Инициализация приложения...');
    
    // Получаем DOM элементы
    loginBtn = document.getElementById('loginBtn');
    logoutBtn = document.getElementById('logoutBtn');
    userEmail = document.getElementById('userEmail');
    authModal = document.getElementById('authModal');
    classModal = document.getElementById('classModal');
    createClassBtn = document.getElementById('createClassBtn');
    createClassBtnInAccount = document.getElementById('createClassBtnInAccount');
    saveClassBtn = document.getElementById('saveClassBtn');
    myClassesSection = document.getElementById('myClassesSection');
    createClassSection = document.getElementById('createClassSection');
    randomizerSection = document.getElementById('randomizerSection');
    savedClasses = document.getElementById('savedClasses');
    startRandomBtn = document.getElementById('startRandomBtn');
    backToClassesBtn = document.getElementById('backToClassesBtn');
    allowRepeatCheckbox = document.getElementById('allowRepeat');
    showNextTwoCheckbox = document.getElementById('showNextTwo');
    absentList = document.getElementById('absentList');
    selectedStudent = document.getElementById('selectedStudent');
    nextStudent1 = document.getElementById('nextStudent1');
    nextStudent2 = document.getElementById('nextStudent2');
    selectedHistory = document.getElementById('selectedHistory');
    currentClassName = document.getElementById('currentClassName');
    notification = document.getElementById('notification');
    
    console.log('✅ DOM элементы получены');
    
    // Инициализация Firebase состояния
    if (auth) {
        auth.onAuthStateChanged((user) => {
            console.log('🔐 Состояние аутентификации:', user ? user.email : 'Нет пользователя');
            
            if (user) {
                currentUser = user;
                localStorage.setItem(localStorageUserKey, JSON.stringify({
                    email: user.email,
                    uid: user.uid,
                    isFirebaseUser: true
                }));
                
            } else {
                currentUser = null;
                localStorage.removeItem(localStorageUserKey);
                
                // Восстановление гостя
                const sessionData = sessionStorage.getItem(sessionStorageKey);
                if (sessionData) {
                    try {
                        const parsedData = JSON.parse(sessionData);
                        if (parsedData.classes && parsedData.classes.length > 0) {
                            const firstClass = parsedData.classes[0];
                            if (firstClass.userId && firstClass.userId.startsWith('guest-')) {
                                currentUser = {
                                    email: 'Гость',
                                    uid: firstClass.userId,
                                    isGuest: true
                                };
                            }
                        }
                    } catch (e) {
                        console.log('❌ Ошибка восстановления гостя:', e);
                    }
                }
            }
            
            updateAuthUI();
        });
    } else {
        console.log('⚠️ Firebase не доступен');
        // Восстановление гостя
        const sessionData = sessionStorage.getItem(sessionStorageKey);
        if (sessionData) {
            try {
                const parsedData = JSON.parse(sessionData);
                if (parsedData.classes && parsedData.classes.length > 0) {
                    const firstClass = parsedData.classes[0];
                    if (firstClass.userId && firstClass.userId.startsWith('guest-')) {
                        currentUser = {
                            email: 'Гость',
                            uid: firstClass.userId,
                            isGuest: true
                        };
                    }
                }
            } catch (e) {
                console.log('❌ Ошибка восстановления гостя:', e);
            }
        }
        updateAuthUI();
    }
    
    // Назначаем обработчики событий
    loginBtn.addEventListener('click', () => openModal(authModal));
    logoutBtn.addEventListener('click', handleLogout);
    
    document.getElementById('signInBtn').addEventListener('click', handleSignIn);
    document.getElementById('signUpBtn').addEventListener('click', handleSignUp);
    document.getElementById('continueWithoutAuthBtn').addEventListener('click', handleContinueWithoutAuth);
    
    createClassBtn.addEventListener('click', function() {
        if (!auth?.currentUser && !currentUser) {
            startAsGuest();
        } else {
            openCreateClassModal();
        }
    });
    
    if (createClassBtnInAccount) {
        createClassBtnInAccount.addEventListener('click', openCreateClassModal);
    }
    saveClassBtn.addEventListener('click', saveClass);
    
    startRandomBtn.addEventListener('click', startRandomizer);
    backToClassesBtn.addEventListener('click', goBackToClasses);
    
    allowRepeatCheckbox.addEventListener('change', function() {
        allowRepeat = this.checked;
    });
    
    showNextTwoCheckbox.addEventListener('change', function() {
        showNextTwo = this.checked;
    });
    
    // Обработчики закрытия модальных окон
    document.querySelectorAll('.close-modal').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            closeModal(modal);
        });
    });
    
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            closeModal(event.target);
        }
    });
    
    console.log('✅ Приложение инициализировано');
}

// Очистка гостевых данных при закрытии вкладки
window.addEventListener('beforeunload', function() {
    if (currentUser?.isGuest) {
        sessionStorage.removeItem(sessionStorageKey);
    }
});