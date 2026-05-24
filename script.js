/**
 * Delivery Rider Merchandise Management System - Script
 * Uses Vanilla JS, LocalStorage, Canvas and HTML5 Print layouts
 */

// Global App State
const state = {
  riders: [],
  currentUser: null,
  activeTab: 'dashboard',
  pagination: {
    currentPage: 1,
    itemsPerPage: 5,
  },
  activeReportType: 'details', // 'details', 'history', 'damages', 'pending'
  editingRiderIndex: -1, // -1 means adding new rider
  draftAutosaveTimer: null,
  deleteIndexConfirm: -1, // index of rider to delete
  temporaryPhotos: {
    rider: '',
    vehicle: '',
    merch: '',
    damage: ''
  }
};
window.state = state;

// Compress and downscale uploaded Base64 image using HTML5 Canvas to prevent LocalStorage QuotaExceededError
function compressImage(base64Str, maxWidth = 320, quality = 0.5) {
  return new Promise((resolve) => {
    if (!base64Str || typeof base64Str !== 'string' || !base64Str.startsWith('data:image/')) {
      resolve(base64Str);
      return;
    }
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      let width = img.width;
      let height = img.height;
      if (width > maxWidth || height > maxWidth) {
        if (width > height) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxWidth) / height);
          height = maxWidth;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      resolve(base64Str);
    };
  });
}

// Default Demo / Seed Data
const DEFAULT_SEED_DATA = [
  {
    company: 'Keeta',
    riderId: 'KT-7080',
    qid: '29633481920',
    name: 'Ahmed Al-Kuwari',
    phone: '+974 5512 3456',
    riderType: 'Bike Rider',
    joiningDate: '2026-03-10',
    merchStatus: 'New Merchandise',
    collectionDate: '2026-03-10',
    returnDate: '',
    replacementDate: '2026-09-10',
    gear: {
      'T-shirt': true,
      'Trouser': true,
      'Helmet': true,
      'Knee Guard': true,
      'Elbow Guard': true,
      'Chest Guard': false,
      'Hand Gloves': true,
      'Small Thermal Bag': true,
      'Big Thermal Bag': true,
      'Delivery Box': true
    },
    damageDetails: '',
    penaltyAmount: 0,
    photos: {
      rider: '',
      vehicle: '',
      merch: '',
      damage: ''
    }
  },
  {
    company: 'Snoonu',
    riderId: 'SN-4490',
    qid: '29837490212',
    name: 'Fatima Al-Thani',
    phone: '+974 6611 7788',
    riderType: 'Bike Rider',
    joiningDate: '2026-02-15',
    merchStatus: 'Replace Merchandise',
    collectionDate: '2026-02-15',
    returnDate: '',
    replacementDate: '2026-05-23',
    gear: {
      'T-shirt': true,
      'Trouser': true,
      'Helmet': true,
      'Knee Guard': true,
      'Elbow Guard': false,
      'Chest Guard': false,
      'Hand Gloves': false,
      'Small Thermal Bag': true,
      'Big Thermal Bag': true,
      'Delivery Box': false
    },
    damageDetails: 'Helmet visor is deeply scratched, big thermal bag zipper is broken.',
    penaltyAmount: 120,
    photos: {
      rider: '',
      vehicle: '',
      merch: '',
      damage: ''
    }
  },
  {
    company: 'Keeta',
    riderId: 'KT-3012',
    qid: '28549837201',
    name: 'Michael Scott',
    phone: '+974 3345 8901',
    riderType: 'Car Driver',
    joiningDate: '2026-01-05',
    merchStatus: 'Old Merchandise',
    collectionDate: '2026-01-05',
    returnDate: '2026-06-15',
    replacementDate: '',
    gear: {
      'T-shirt': true,
      'Trouser': true,
      'Small Thermal Bag': true,
      'Big Thermal Bag': true
    },
    damageDetails: '',
    penaltyAmount: 0,
    photos: {
      rider: '',
      vehicle: '',
      merch: '',
      damage: ''
    }
  },
  {
    company: 'Snoonu',
    riderId: 'SN-8821',
    qid: '29141029483',
    name: 'Rajesh Sharma',
    phone: '+974 7789 4412',
    riderType: 'Bike Rider',
    joiningDate: '2025-11-20',
    merchStatus: 'New Merchandise',
    collectionDate: '2025-11-20',
    returnDate: '',
    replacementDate: '',
    gear: {
      'T-shirt': true,
      'Trouser': true,
      'Helmet': true,
      'Knee Guard': true,
      'Elbow Guard': true,
      'Chest Guard': true,
      'Hand Gloves': true,
      'Small Thermal Bag': true,
      'Big Thermal Bag': true,
      'Delivery Box': true
    },
    damageDetails: '',
    penaltyAmount: 0,
    photos: {
      rider: '',
      vehicle: '',
      merch: '',
      damage: ''
    }
  },
  {
    company: 'Keeta',
    riderId: 'KT-5110',
    qid: '29549837210',
    name: 'Isabella Santos',
    phone: '+974 5500 9922',
    riderType: 'Car Driver',
    joiningDate: '2026-04-18',
    merchStatus: 'Replace Merchandise',
    collectionDate: '2026-04-18',
    returnDate: '',
    replacementDate: '2026-05-25',
    gear: {
      'T-shirt': true,
      'Trouser': false,
      'Small Thermal Bag': true,
      'Big Thermal Bag': false
    },
    damageDetails: 'Car-delivery heavy insulation bag is completely missing during shift handovers.',
    penaltyAmount: 250,
    photos: {
      rider: '',
      vehicle: '',
      merch: '',
      damage: ''
    }
  }
];

// Gear item checklists definitions
const BIKE_GLIST = [
  'T-shirt', 'Trouser', 'Helmet', 'Knee Guard', 'Elbow Guard', 
  'Chest Guard', 'Hand Gloves', 'Small Thermal Bag', 'Big Thermal Bag', 'Delivery Box'
];

const CAR_GLIST = [
  'T-shirt', 'Trouser', 'Small Thermal Bag', 'Big Thermal Bag'
];

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  initLocalStorage();
  checkAuthentication();
  initTimeWidget();
  setupEventListeners();
  
  // Hide initial page loader
  setTimeout(() => {
    const loadingScreen = document.getElementById('loading');
    if (loadingScreen) {
      loadingScreen.style.opacity = '0';
      setTimeout(() => {
        loadingScreen.style.display = 'none';
      }, 500);
    }
  }, 800);
});

// Default Merchandise Categories config dictionary
const DEFAULT_CATEGORIES_DATA = {
  'T-shirt': { description: 'Standard high-visibility dry-fit uniform t-shirt with brand logo', cost: 45, photo: '', appliesTo: ['Bike Rider', 'Car Driver'] },
  'Trouser': { description: 'Reflective cargo uniform trousers for all delivery shifts', cost: 65, photo: '', appliesTo: ['Bike Rider', 'Car Driver'] },
  'Helmet': { description: 'Safety-certified high-visibility helmet with adjustable cheek strap', cost: 120, photo: '', appliesTo: ['Bike Rider'] },
  'Knee Guard': { description: 'Impact resistant heavy duty articulated knee protection caps', cost: 40, photo: '', appliesTo: ['Bike Rider'] },
  'Elbow Guard': { description: 'Articulated hard-shell protective elbow pads for safety', cost: 35, photo: '', appliesTo: ['Bike Rider'] },
  'Chest Guard': { description: 'Padded protective high-visibility chest and back guard vest', cost: 85, photo: '', appliesTo: ['Bike Rider'] },
  'Hand Gloves': { description: 'All-weather reflective gripping tactical protective gloves', cost: 25, photo: '', appliesTo: ['Bike Rider'] },
  'Small Thermal Bag': { description: 'Compact heat isolation backpack for lighter parcel and snack deliveries', cost: 75, photo: '', appliesTo: ['Bike Rider', 'Car Driver'] },
  'Big Thermal Bag': { description: 'Heavy insulation pizza and hot food storage delivery backpack', cost: 150, photo: '', appliesTo: ['Bike Rider', 'Car Driver'] },
  'Delivery Box': { description: 'Rigid fiberglass trunk box with integrated locking bracket fasteners', cost: 200, photo: '', appliesTo: ['Bike Rider'] }
};

const getBikeGearList = () => {
  if (!state.categories) return BIKE_GLIST;
  return Object.keys(state.categories).filter(name => state.categories[name].appliesTo.includes('Bike Rider'));
};

const getCarGearList = () => {
  if (!state.categories) return CAR_GLIST;
  return Object.keys(state.categories).filter(name => state.categories[name].appliesTo.includes('Car Driver'));
};

// Cache Databases Setup
function initLocalStorage() {
  if (!localStorage.getItem('merg_riders_db')) {
    localStorage.setItem('merg_riders_db', JSON.stringify(DEFAULT_SEED_DATA));
  }
  state.riders = JSON.parse(localStorage.getItem('merg_riders_db'));

  if (!localStorage.getItem('merg_categories_db')) {
    localStorage.setItem('merg_categories_db', JSON.stringify(DEFAULT_CATEGORIES_DATA));
  }
  state.categories = JSON.parse(localStorage.getItem('merg_categories_db'));

  if (!localStorage.getItem('merg_registered_users')) {
    localStorage.setItem('merg_registered_users', JSON.stringify([
      { username: 'admin', password: 'admin123', fullname: 'System Admin', role: 'Logistics Officer' }
    ]));
  }
}

// Authentication Check routine
function checkAuthentication() {
  const rememberedUser = localStorage.getItem('merg_auth_remember');
  const sessionUser = sessionStorage.getItem('merg_auth_session');
  
  if (rememberedUser) {
    state.currentUser = JSON.parse(rememberedUser);
  } else if (sessionUser) {
    state.currentUser = JSON.parse(sessionUser);
  }

  const authScreen = document.getElementById('auth-screen');
  const adminShell = document.getElementById('admin-shell');

  if (state.currentUser) {
    authScreen.style.display = 'none';
    adminShell.style.display = 'flex';
    document.getElementById('user-display-name').textContent = state.currentUser.username;
    
    // Set dynamic custom role and initials avatar based on current admin context
    const userRole = state.currentUser.role || 'Logistics Officer';
    const displayRoleElem = document.getElementById('user-display-role');
    if (displayRoleElem) {
      displayRoleElem.textContent = userRole;
    }

    const initials = state.currentUser.username.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    const avatarElem = document.getElementById('avatar-circle');
    if (avatarElem) {
      avatarElem.textContent = initials || 'AD';
    }
    
    // Initialise displays
    renderDashboard();
    renderRidersTable();
    initBadgeGenerator();
    renderReportPreview();
    renderCategoriesTab();
  } else {
    authScreen.style.display = 'flex';
    adminShell.style.display = 'none';
  }
}

// Global Live Clocks
function initTimeWidget() {
  const clockElement = document.getElementById('current-clock-display');
  
  function updateClock() {
    const now = new Date();
    // Use user specified format or realistic ticking
    const options = { 
      year: 'numeric', 
      month: 'short', 
      day: '2-digit',
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      hour12: false,
      timeZone: 'UTC'
    };
    
    // Formatter
    const formatter = new Intl.DateTimeFormat('en-GB', options);
    clockElement.textContent = 'UTC ' + formatter.format(now).replace(',', ' |');
  }
  
  setInterval(updateClock, 1000);
  updateClock();
}

// Set Event Receivers
function setupEventListeners() {
  // Login triggers
  document.getElementById('login-form').addEventListener('submit', handleLogin);
  document.getElementById('toggle-password').addEventListener('click', togglePasswordVisibility);
  document.getElementById('logout-btn').addEventListener('click', handleLogout);

  // UI View toggles between login and custom user creation options
  document.getElementById('link-show-register').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('login-form').style.display = 'none';
    document.getElementById('register-form').style.display = 'block';
  });

  document.getElementById('link-show-login').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('register-form').style.display = 'none';
    document.getElementById('login-form').style.display = 'block';
  });

  document.getElementById('register-form').addEventListener('submit', handleRegister);
  document.getElementById('toggle-reg-password').addEventListener('click', toggleRegPasswordVisibility);

  // Sidebar Menu toggling
  const sidebarLinks = document.querySelectorAll('.sidebar-link');
  sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const tabName = link.getAttribute('data-tab');
      switchTab(tabName);
    });
  });

  // Mobile Menu triggers
  const mobMenuBtn = document.getElementById('mob-menu-btn');
  const sidebar = document.getElementById('sidebar');
  mobMenuBtn.addEventListener('click', () => {
    sidebar.classList.toggle('active');
  });

  // Close mobile sidebar upon clicking item
  sidebarLinks.forEach(link => {
    link.addEventListener('click', () => {
      sidebar.classList.remove('active');
    });
  });

  // Dark light theme switcher
  document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);

  // Dashboard quick triggers
  document.getElementById('dash-quick-add-btn').addEventListener('click', () => {
    openRiderModal();
  });
  document.getElementById('btn-show-data-tab').addEventListener('click', () => {
    switchTab('riders');
  });

  // Data Management view actions
  document.getElementById('btn-open-add-rider-modal').addEventListener('click', () => {
    openRiderModal();
  });

  // Filters listeners
  document.getElementById('filter-search-input').addEventListener('input', () => {
    state.pagination.currentPage = 1;
    renderRidersTable();
  });
  document.getElementById('filter-company-select').addEventListener('change', () => {
    state.pagination.currentPage = 1;
    renderRidersTable();
  });
  document.getElementById('filter-type-select').addEventListener('change', () => {
    state.pagination.currentPage = 1;
    renderRidersTable();
  });
  document.getElementById('filter-status-select').addEventListener('change', () => {
    state.pagination.currentPage = 1;
    renderRidersTable();
  });
  document.getElementById('filter-sort-select').addEventListener('change', () => {
    state.pagination.currentPage = 1;
    renderRidersTable();
  });

  // Pagination triggers
  document.getElementById('prev-page-btn').addEventListener('click', () => {
    if (state.pagination.currentPage > 1) {
      state.pagination.currentPage--;
      renderRidersTable();
    }
  });
  document.getElementById('next-page-btn').addEventListener('click', () => {
    const totalPages = Math.ceil(getFilteredRiders().length / state.pagination.itemsPerPage);
    if (state.pagination.currentPage < totalPages) {
      state.pagination.currentPage++;
      renderRidersTable();
    }
  });

  // Popup Modal Closer bindings
  document.getElementById('form-modal-close-btn').addEventListener('click', closeRiderModal);
  document.getElementById('form-cancel-btn').addEventListener('click', closeRiderModal);
  
  document.getElementById('detail-modal-close-btn').addEventListener('click', closeDetailModal);
  document.getElementById('detail-modal-close-footer-btn').addEventListener('click', closeDetailModal);

  document.getElementById('confirm-modal-close').addEventListener('click', closeConfirmModal);
  document.getElementById('confirm-delete-cancel-btn').addEventListener('click', closeConfirmModal);
  document.getElementById('confirm-delete-confirm-btn').addEventListener('click', handleConfirmedDelete);

  // Gear dynamic rendering based on vehicle select
  const riderTypeSelect = document.getElementById('field-rider-type');
  riderTypeSelect.addEventListener('change', (e) => {
    renderGearCheckboxes(e.target.value);
  });

  // Base64 file loaders event receivers
  setupFileInputs();

  // Save Rider form trigger
  document.getElementById('form-save-btn').addEventListener('click', handleSaveRiderForm);

  // Form Fields draft autosave listeners
  setupDraftAutosave();

  // Reports interactive categories triggers
  document.getElementById('report-type-details').addEventListener('click', () => {
    setReportType('details');
  });
  document.getElementById('report-type-history').addEventListener('click', () => {
    setReportType('history');
  });
  document.getElementById('report-type-damages').addEventListener('click', () => {
    setReportType('damages');
  });
  document.getElementById('report-type-pending').addEventListener('click', () => {
    setReportType('pending');
  });
  
  document.getElementById('report-company-select').addEventListener('change', () => {
    renderReportPreview();
  });
  
  // Custom interactive export suite modal triggers
  document.getElementById('print-active-report-btn').addEventListener('click', () => {
    document.getElementById('export-options-modal').classList.add('active');
  });

  document.getElementById('export-modal-close-btn').addEventListener('click', () => {
    document.getElementById('export-options-modal').classList.remove('active');
  });

  document.getElementById('export-modal-cancel-btn').addEventListener('click', () => {
    document.getElementById('export-options-modal').classList.remove('active');
  });

  document.getElementById('export-option-print').addEventListener('click', () => {
    document.getElementById('export-options-modal').classList.remove('active');
    window.print();
  });

  document.getElementById('export-option-html').addEventListener('click', () => {
    document.getElementById('export-options-modal').classList.remove('active');
    exportReportToHTMLFile();
  });

  document.getElementById('export-option-csv').addEventListener('click', () => {
    document.getElementById('export-options-modal').classList.remove('active');
    exportReportToCSVFile();
  });

  // CSV Bulk Upload Modal toggles
  document.getElementById('btn-open-csv-import-modal').addEventListener('click', () => {
    document.getElementById('csv-import-modal').classList.add('active');
    document.getElementById('csv-file-status-info').style.display = 'none';
    document.getElementById('csv-file-input').value = '';
    document.getElementById('csv-paste-textarea').value = '';
  });

  document.getElementById('dash-quick-csv-btn').addEventListener('click', () => {
    document.getElementById('csv-import-modal').classList.add('active');
    document.getElementById('csv-file-status-info').style.display = 'none';
    document.getElementById('csv-file-input').value = '';
    document.getElementById('csv-paste-textarea').value = '';
  });

  document.getElementById('form-modal-switch-csv-btn').addEventListener('click', () => {
    document.getElementById('rider-form-modal').classList.remove('active');
    document.getElementById('csv-import-modal').classList.add('active');
    document.getElementById('csv-file-status-info').style.display = 'none';
    document.getElementById('csv-file-input').value = '';
    document.getElementById('csv-paste-textarea').value = '';
  });

  document.getElementById('csv-modal-close-btn').addEventListener('click', () => {
    document.getElementById('csv-import-modal').classList.remove('active');
  });

  document.getElementById('csv-modal-cancel-btn').addEventListener('click', () => {
    document.getElementById('csv-import-modal').classList.remove('active');
  });

  document.getElementById('btn-download-csv-template').addEventListener('click', downloadCSVTemplate);
  document.getElementById('btn-load-csv-demo').addEventListener('click', loadCSVDemoData);

  // File choice trigger
  const csvFileInput = document.getElementById('csv-file-input');
  csvFileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleCSVFileSelected(e.target.files[0]);
    }
  });

  // Drag and drop setup for CSV importing
  const dzone = document.getElementById('csv-drag-drop-zone');
  dzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dzone.style.background = 'rgba(0,123,255,0.05)';
    dzone.style.borderColor = 'var(--primary-blue)';
  });

  dzone.addEventListener('dragleave', () => {
    dzone.style.background = 'var(--bg-light)';
    dzone.style.borderColor = 'var(--border-color)';
  });

  dzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dzone.style.background = 'var(--bg-light)';
    dzone.style.borderColor = 'var(--border-color)';
    if (e.dataTransfer.files.length > 0) {
      csvFileInput.files = e.dataTransfer.files;
      handleCSVFileSelected(e.dataTransfer.files[0]);
    }
  });

  // CSV Import Action Execution
  document.getElementById('csv-modal-import-btn').addEventListener('click', handleCSVImportAction);

  // ID Badging event triggers
  document.getElementById('badge-rider-dropdown').addEventListener('change', (e) => {
    renderBadgePreview(e.target.value);
  });
  document.getElementById('badge-print-btn').addEventListener('click', () => {
    const activeRiderId = document.getElementById('badge-rider-dropdown').value;
    printIDBadge(activeRiderId);
  });

  // Backup sync event receivers
  document.getElementById('btn-backup-download').addEventListener('click', handleDownloadBackup);
  document.getElementById('btn-export-singlefile').addEventListener('click', handleExportSingleFileApp);
  document.getElementById('btn-backup-restore').addEventListener('click', handleRestoreBackup);
  document.getElementById('btn-backup-demo-data').addEventListener('click', handleReloadDemoData);
  document.getElementById('btn-backup-clear-data').addEventListener('click', handleClearRosterRecords);
  document.getElementById('btn-backup-factory-reset').addEventListener('click', handleFactoryReset);

  // Category tab event listeners
  document.getElementById('btn-reset-categories').addEventListener('click', resetCategoriesToDefault);
  document.getElementById('btn-open-add-category-modal').addEventListener('click', () => {
    openCategoryEditModal(null);
  });
  document.getElementById('category-modal-close-btn').addEventListener('click', closeCategoryModal);
  document.getElementById('category-modal-cancel-btn').addEventListener('click', closeCategoryModal);
  document.getElementById('category-modal-save-btn').addEventListener('click', handleSaveCategoryForm);

  // Category Master Reference photo file select listener
  document.getElementById('upload-category-photo').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast('File Too Large', 'Please upload images under 5MB.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64Str = event.target.result;
        compressImage(base64Str).then((compressedBase64) => {
          state.temporaryCategoryPhoto = compressedBase64;
          drawCategoryPhotoPreview(compressedBase64);
        });
      };
      reader.readAsDataURL(file);
    }
  });

  // Lightbox close listeners
  const lightbox = document.getElementById('lightbox-overlay');
  const lightboxClose = document.getElementById('lightbox-close');
  if (lightbox && lightboxClose) {
    lightboxClose.addEventListener('click', () => {
      lightbox.style.display = 'none';
    });
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) {
        lightbox.style.display = 'none';
      }
    });
  }
}


// Theme Switch Controller
function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const targetTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', targetTheme);
  
  // Adapt icon representation inside toggler
  const btn = document.getElementById('theme-toggle-btn');
  if (targetTheme === 'dark') {
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
  } else {
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
  }
}

// Router Switch tabs logic
function switchTab(tabName) {
  state.activeTab = tabName;
  
  // CSS Active menu highlight updates
  const sidebarLinks = document.querySelectorAll('.sidebar-link');
  sidebarLinks.forEach(link => {
    const parentItem = link.closest('.sidebar-item');
    if (link.getAttribute('data-tab') === tabName) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Toggle active sections display
  const pageSections = document.querySelectorAll('.page-section');
  pageSections.forEach(section => {
    if (section.id === `tab-${tabName}`) {
      section.classList.add('active');
    } else {
      section.classList.remove('active');
    }
  });

  // Special tab activations callbacks
  if (tabName === 'dashboard') {
    renderDashboard();
  } else if (tabName === 'riders') {
    renderRidersTable();
  } else if (tabName === 'reports') {
    renderReportPreview();
  } else if (tabName === 'badges') {
    initBadgeGenerator();
  } else if (tabName === 'backup') {
    updateBackupStatusPanel();
  } else if (tabName === 'categories') {
    renderCategoriesTab();
  }
}


/* Authentication logic */
function handleLogin(e) {
  e.preventDefault();
  const userInp = document.getElementById('username').value.trim();
  const passInp = document.getElementById('password').value;
  const remember = document.getElementById('remember-me').checked;

  const users = JSON.parse(localStorage.getItem('merg_registered_users')) || [];
  const loggedUser = users.find(u => u.username.toLowerCase() === userInp.toLowerCase() && u.password === passInp);

  if (loggedUser) {
    const sessionUserData = { 
      username: loggedUser.fullname || loggedUser.username, 
      role: loggedUser.role || 'Logistics Officer' 
    };
    state.currentUser = sessionUserData;
    
    if (remember) {
      localStorage.setItem('merg_auth_remember', JSON.stringify(sessionUserData));
    } else {
      sessionStorage.setItem('merg_auth_session', JSON.stringify(sessionUserData));
    }

    showToast('Success', `Authenticated successfully as ${sessionUserData.username}!`, 'success');
    checkAuthentication();
  } else {
    showToast('Login Failed', 'Invalid username or password details.', 'error');
  }
}

function handleRegister(e) {
  e.preventDefault();
  const regKey = document.getElementById('reg-key').value.trim();
  const username = document.getElementById('reg-username').value.trim();
  const fullname = document.getElementById('reg-fullname').value.trim();
  const password = document.getElementById('reg-password').value;
  const role = document.getElementById('reg-role').value;

  if (regKey !== 'security123') {
    showToast('Registration Error', 'Invalid Registration Key code.', 'error');
    return;
  }

  if (username.length < 3) {
    showToast('Registration Error', 'Username must be at least 3 characters.', 'error');
    return;
  }

  if (password.length < 5) {
    showToast('Registration Error', 'Password must be at least 5 characters.', 'error');
    return;
  }

  const users = JSON.parse(localStorage.getItem('merg_registered_users')) || [];
  const existing = users.find(u => u.username.toLowerCase() === username.toLowerCase());
  
  if (existing) {
    showToast('Registration Error', 'This username is already registered.', 'error');
    return;
  }

  const newUser = { username, password, fullname, role };
  users.push(newUser);
  localStorage.setItem('merg_registered_users', JSON.stringify(users));

  showToast('Account Created', `Created user ${username} successfully!`, 'success');
  
  // Pivot UI forms back to login form and prefill username
  document.getElementById('register-form').style.display = 'none';
  document.getElementById('login-form').style.display = 'block';
  document.getElementById('username').value = username;
  document.getElementById('password').value = '';
  document.getElementById('register-form').reset();
  // Retain key placeholder
  document.getElementById('reg-key').value = 'security123';
}

function togglePasswordVisibility() {
  const passFld = document.getElementById('password');
  const icon = document.getElementById('eye-icon');
  
  if (passFld.type === 'password') {
    passFld.type = 'text';
    // Slash eye svg
    icon.innerHTML = `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>`;
  } else {
    passFld.type = 'password';
    icon.innerHTML = `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>`;
  }
}

function toggleRegPasswordVisibility() {
  const passFld = document.getElementById('reg-password');
  const icon = document.getElementById('reg-eye-icon');
  
  if (passFld.type === 'password') {
    passFld.type = 'text';
    // Slash eye svg
    icon.innerHTML = `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>`;
  } else {
    passFld.type = 'password';
    icon.innerHTML = `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>`;
  }
}

function handleLogout() {
  localStorage.removeItem('merg_auth_remember');
  sessionStorage.removeItem('merg_auth_session');
  state.currentUser = null;
  
  // Reset forms
  document.getElementById('login-form').reset();
  
  showToast('Logged Out', 'Safely closed your current session.', 'warning');
  checkAuthentication();
}


/* Dashboard Render Engine */
function renderDashboard() {
  const riders = state.riders;
  
  // Dashboard card calculations
  const totalRiders = riders.length;
  const bikeRiders = riders.filter(r => r.riderType === 'Bike Rider').length;
  const carDrivers = riders.filter(r => r.riderType === 'Car Driver').length;
  
  const damagedMerch = riders.filter(r => r.penaltyAmount > 0).length;
  const pendingReturns = riders.filter(r => r.returnDate !== '').length;
  
  // Estimate returned merchandise, say riders logged with 'Old Merchandise' or have completed returns
  const returnedMerch = riders.filter(r => r.returnDate !== '' && new Date(r.returnDate) < new Date()).length;

  document.getElementById('stats-total-riders').textContent = totalRiders;
  document.getElementById('stats-bike-riders').textContent = bikeRiders;
  document.getElementById('stats-car-drivers').textContent = carDrivers;
  document.getElementById('stats-returned-merch').textContent = returnedMerch;
  document.getElementById('stats-damaged-merch').textContent = damagedMerch;
  document.getElementById('stats-pending-returns').textContent = pendingReturns;

  // Render quick percentages
  const keetaCount = riders.filter(r => r.company === 'Keeta').length;
  const snoonuCount = riders.filter(r => r.company === 'Snoonu').length;
  
  document.getElementById('label-keeta-count').textContent = `${keetaCount} Rider${keetaCount === 1 ? '' : 's'}`;
  document.getElementById('label-snoonu-count').textContent = `${snoonuCount} Rider${snoonuCount === 1 ? '' : 's'}`;
  
  const keetaPct = totalRiders > 0 ? (keetaCount / totalRiders) * 100 : 0;
  const snoonuPct = totalRiders > 0 ? (snoonuCount / totalRiders) * 100 : 0;
  
  document.getElementById('bar-keeta-percent').style.width = `${keetaPct}%`;
  document.getElementById('bar-snoonu-percent').style.width = `${snoonuPct}%`;

  // Total liabilities
  const totalPenalties = riders.reduce((acc, rider) => acc + (parseFloat(rider.penaltyAmount) || 0), 0);
  document.getElementById('stats-total-penalties').textContent = `QAR ${totalPenalties.toFixed(2)}`;

  // Custom Canvas chart drawing (Distribution metrics)
  drawDistributionChart();

  // Render recent 3 records onto dashboard table
  const recentRiders = [...riders].sort((a,b) => new Date(b.joiningDate) - new Date(a.joiningDate)).slice(0, 3);
  const recentTbody = document.getElementById('dashboard-recent-activity-tbody');
  recentTbody.innerHTML = '';

  if (recentRiders.length === 0) {
    recentTbody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-muted); padding:30px;">No registered active entries available.</td></tr>`;
  } else {
    recentRiders.forEach(rider => {
      const isKeeta = rider.company === 'Keeta';
      recentTbody.innerHTML += `
        <tr>
          <td><span class="badge ${isKeeta ? 'badge-keeta' : 'badge-snoonu'}">${rider.company}</span></td>
          <td><span style="font-family:var(--font-mono); font-weight:600;">${rider.riderId}</span></td>
          <td style="font-weight: 500;">${rider.name}</td>
          <td>${rider.riderType}</td>
          <td><span class="badge badge-blue">${rider.merchStatus}</span></td>
          <td>${formatDate(rider.joiningDate)}</td>
        </tr>
      `;
    });
  }
}

// Complete Pure HTML5 Canvas Charting Engine
function drawDistributionChart() {
  const canvas = document.getElementById('chartCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Handle high DPI retina display scaling
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * devicePixelRatio;
  canvas.height = rect.height * devicePixelRatio;
  ctx.scale(devicePixelRatio, devicePixelRatio);

  const width = rect.width;
  const height = rect.height;

  // Clear canvas
  ctx.clearRect(0, 0, width, height);

  // Group computations
  const riders = state.riders;
  const categories = {
    'Keeta Bikes': riders.filter(r => r.company === 'Keeta' && r.riderType === 'Bike Rider').length,
    'Keeta Cars': riders.filter(r => r.company === 'Keeta' && r.riderType === 'Car Driver').length,
    'Snoonu Bikes': riders.filter(r => r.company === 'Snoonu' && r.riderType === 'Bike Rider').length,
    'Snoonu Cars': riders.filter(r => r.company === 'Snoonu' && r.riderType === 'Car Driver').length,
  };

  const keys = Object.keys(categories);
  const values = Object.values(categories);
  const maxValue = Math.max(...values, 4); // Always have at least grid of 4

  // Padding definitions
  const chartPadding = { left: 40, right: 20, top: 20, bottom: 40 };
  const graphWidth = width - chartPadding.left - chartPadding.right;
  const graphHeight = height - chartPadding.top - chartPadding.bottom;

  // Draw grid lines (horizontal)
  const gridLinesCount = 4;
  ctx.strokeStyle = getThemeColor('--border-color');
  ctx.lineWidth = 1;
  ctx.fillStyle = getThemeColor('--text-muted');
  ctx.font = '10px sans-serif';

  for (let i = 0; i <= gridLinesCount; i++) {
    const yVal = Math.round((maxValue / gridLinesCount) * i);
    const yCo = chartPadding.top + graphHeight - (yVal / maxValue) * graphHeight;
    
    // Draw line
    ctx.beginPath();
    ctx.moveTo(chartPadding.left, yCo);
    ctx.lineTo(chartPadding.left + graphWidth, yCo);
    ctx.stroke();

    // Draw text value
    ctx.fillText(yVal, chartPadding.left - 18, yCo + 3);
  }

  // Draw vertical axis base
  ctx.strokeStyle = getThemeColor('--border-color');
  ctx.beginPath();
  ctx.moveTo(chartPadding.left, chartPadding.top);
  ctx.lineTo(chartPadding.left, chartPadding.top + graphHeight);
  ctx.lineTo(chartPadding.left + graphWidth, chartPadding.top + graphHeight);
  ctx.stroke();

  // Draw visual columns
  const barCount = keys.length;
  const colSpacing = 24;
  const barWidth = (graphWidth - colSpacing * (barCount + 1)) / barCount;

  keys.forEach((key, index) => {
    const val = values[index];
    const barHeight = maxValue > 0 ? (val / maxValue) * graphHeight : 0;
    const xCo = chartPadding.left + colSpacing + index * (barWidth + colSpacing);
    const yCo = chartPadding.top + graphHeight - barHeight;

    // Define color themes inspired based on Keeta/Snoonu
    let fillColor = '#FFC107'; // Yellow
    if (key.includes('Snoonu')) {
      fillColor = '#28A745'; // Green
    }

    // Shadow columns styled modern and rounded
    ctx.fillStyle = fillColor;
    
    // Draw Rounded Bar
    drawRoundedRect(ctx, xCo, yCo, barWidth, barHeight, 6);

    // Write metric counter atop columns
    ctx.fillStyle = getThemeColor('--text-dark');
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(val, xCo + barWidth / 2, yCo - 6);

    // Label column axis
    ctx.fillStyle = getThemeColor('--text-muted');
    ctx.font = '10px sans-serif';
    ctx.fillText(key, xCo + barWidth / 2, chartPadding.top + graphHeight + 18);
  });
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  if (height < radius) radius = height > 0 ? height : 1;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height);
  ctx.lineTo(x, y + height);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
}

// Retrieve direct current CSS visual variable colors
function getThemeColor(variable) {
  return getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
}


/* Data management Roster Table */
function getFilteredRiders() {
  const riders = state.riders;
  const search = document.getElementById('filter-search-input').value.toLowerCase().trim();
  const company = document.getElementById('filter-company-select').value;
  const type = document.getElementById('filter-type-select').value;
  const status = document.getElementById('filter-status-select').value;
  const sort = document.getElementById('filter-sort-select').value;

  let result = riders.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(search) || 
                          r.riderId.toLowerCase().includes(search) || 
                          (r.qid && r.qid.toLowerCase().includes(search)) || 
                          r.phone.includes(search);
    const matchesCompany = !company || r.company === company;
    const matchesType = !type || r.riderType === type;
    const matchesStatus = !status || r.merchStatus === status;

    return matchesSearch && matchesCompany && matchesType && matchesStatus;
  });

  // Handle Sort parameters
  if (sort === 'date-desc') {
    result.sort((a,b) => new Date(b.joiningDate) - new Date(a.joiningDate));
  } else if (sort === 'date-asc') {
    result.sort((a,b) => new Date(a.joiningDate) - new Date(b.joiningDate));
  } else if (sort === 'name-asc') {
    result.sort((a,b) => a.name.localeCompare(b.name));
  }

  return result;
}

function renderRidersTable() {
  const filtered = getFilteredRiders();
  const tbody = document.getElementById('riders-list-tbody');
  tbody.innerHTML = '';

  const total = filtered.length;
  const limit = state.pagination.itemsPerPage;
  const page = state.pagination.currentPage;
  const start = (page - 1) * limit;
  const end = Math.min(start + limit, total);

  // Pagination disabled switches
  document.getElementById('prev-page-btn').disabled = page === 1;
  document.getElementById('next-page-btn').disabled = end >= total;

  document.getElementById('pagination-info-label').textContent = 
    total > 0 ? `Showing ${start + 1} to ${end} of ${total} Registered Riders` : `Showing 0 to 0 of 0 Registered Riders`;

  if (total === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10">
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
            </svg>
            <h3>No Riders Matches Found</h3>
            <p>Please adjust your query filters or click "Register Rider" to create a new profile documentation card.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  const paginated = filtered.slice(start, end);

  paginated.forEach((rider) => {
    // Determine array global index for mapping
    const originalIndex = state.riders.findIndex(r => r.riderId === rider.riderId);
    
    // Check if damage has penalty
    const penaltyBadge = rider.penaltyAmount > 0 ? 
      `<span class="badge badge-red" style="font-weight: 600;">QAR ${rider.penaltyAmount}</span>` : 
      `<span class="badge badge-snoonu" style="padding:2px 8px; font-size:11px;">Clear</span>`;

    // Render photo element
    const profileImg = rider.photos.rider ? 
      `<img src="${rider.photos.rider}" style="width:36px; height:36px; object-fit:cover; border-radius:50%; border:1px solid var(--border-color);" />` : 
      `<div class="user-avatar" style="width:36px; height:36px; font-size:11px;">${rider.name.substring(0,2).toUpperCase()}</div>`;

    const isKeeta = rider.company === 'Keeta';

    tbody.innerHTML += `
      <tr>
        <td><div style="display:flex; justify-content:center;">${profileImg}</div></td>
        <td><span class="badge ${isKeeta ? 'badge-keeta' : 'badge-snoonu'}">${rider.company}</span></td>
        <td><span style="font-family:var(--font-mono); font-weight:700;">${rider.riderId}</span></td>
        <td><span style="font-family:var(--font-mono); font-size:11.5px; color:var(--text-dark);">${rider.qid || '<span style="color:var(--text-muted); font-style:italic; font-size:11px;">Not Set</span>'}</span></td>
        <td style="font-weight: 500;">${rider.name}</td>
        <td>${rider.phone}</td>
        <td>${rider.riderType}</td>
        <td><span class="badge badge-blue">${rider.merchStatus}</span></td>
        <td>${formatDate(rider.joiningDate)}</td>
        <td>${penaltyBadge}</td>
        <td class="print-hide">
          <div class="btn-group">
            <button class="btn-icon-only btn-edit" onclick="window.dispatchAction('edit', ${originalIndex})" title="Edit Details">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
            </button>
            <button class="btn-icon-only btn-edit" onclick="window.dispatchAction('view', ${originalIndex})" title="View Details Dashboard">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            </button>
            <button class="btn-icon-only btn-delete" onclick="window.dispatchAction('delete', ${originalIndex})" title="Delete Rider">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px;height:14px;"><path d="M3 6h18"></path><path d="M19 6v14A2 2 0 0 1 17 22H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  });
}

// Global action dispatching bridge for dynamic button event hooks (avoid inline evaluation issues in strict sandboxes)
window.dispatchAction = (action, idx) => {
  if (action === 'edit') {
    openRiderModal(idx);
  } else if (action === 'view') {
    openDetailModal(idx);
  } else if (action === 'delete') {
    openConfirmDeleteModal(idx);
  }
};


/* Create / Update (Rider Modal Popup) */
function openRiderModal(idx = -1) {
  state.editingRiderIndex = idx;
  const modal = document.getElementById('rider-form-modal');
  const modalTitle = document.getElementById('form-modal-title');
  const form = document.getElementById('rider-entry-form');
  
  // Clear file uploads cache variables
  state.temporaryPhotos = { rider: '', vehicle: '', merch: '', damage: '' };
  state.temporaryMerchPhotos = {};
  
  // Handle reset fields
  form.reset();
  clearPhotoPreviews();

  if (idx !== -1) {
    // Edit Mode properties population
    modalTitle.textContent = "Edit Rider Portfolio Documentation";
    const rider = state.riders[idx];

    document.getElementById('field-company').value = rider.company;
    document.getElementById('field-rider-id').value = rider.riderId;
    document.getElementById('field-rider-id').disabled = false; // Enabled per user request
    document.getElementById('field-qid').value = rider.qid || '';
    document.getElementById('field-name').value = rider.name;
    document.getElementById('field-phone').value = rider.phone;
    document.getElementById('field-rider-type').value = rider.riderType;
    document.getElementById('field-joining-date').value = rider.joiningDate;
    document.getElementById('field-merch-status').value = rider.merchStatus;
    
    document.getElementById('field-collection-date').value = rider.collectionDate || '';
    document.getElementById('field-return-date').value = rider.returnDate || '';
    document.getElementById('field-replacement-date').value = rider.replacementDate || '';
    document.getElementById('field-damage-details').value = rider.damageDetails || '';
    document.getElementById('field-penalty-amount').value = rider.penaltyAmount || 0;

    // Restore state.temporaryMerchPhotos from rider.gear rich objects
    if (rider.gear) {
      Object.entries(rider.gear).forEach(([item, val]) => {
        if (val && typeof val === 'object' && val.photo) {
          state.temporaryMerchPhotos[item] = val.photo;
        }
      });
    }

    // Load existing gear checklists
    renderGearCheckboxes(rider.riderType, rider.gear);

    // Photos preview restore
    state.temporaryPhotos = { ...rider.photos };
    for (const type of ['rider', 'vehicle', 'merch', 'damage']) {
      if (rider.photos[type]) {
        drawPhotoPreview(type, rider.photos[type]);
      }
    }
  } else {
    // Add Mode
    modalTitle.textContent = "Register New Logistics Rider";
    document.getElementById('field-rider-id').disabled = false;
    document.getElementById('gear-checklist-container').style.display = 'none';
    
    // Check if recovery draft exists in LocalStorage cache
    checkFormDraftRecovery();
  }

  modal.classList.add('active');
}

function closeRiderModal() {
  document.getElementById('rider-form-modal').classList.remove('active');
  document.getElementById('draft-alert-box').style.display = 'none';
  state.editingRiderIndex = -1;
}

// Gear list checkboxes compiler
function renderGearCheckboxes(riderType, activeGear = {}) {
  const container = document.getElementById('gear-checklist-container');
  const grid = document.getElementById('checklist-interactive-grid');
  const badge = document.getElementById('checklist-category-badge');
  const valBadge = document.getElementById('checklist-title-label');
  
  if (!riderType) {
    container.style.display = 'none';
    return;
  }

  container.style.display = 'block';
  grid.innerHTML = '';

  const gearSource = riderType === 'Bike Rider' ? getBikeGearList() : getCarGearList();
  badge.textContent = riderType;
  
  if (riderType === 'Bike Rider') {
    badge.className = 'badge badge-keeta';
    valBadge.textContent = "Bike Gear Pack Checklist";
  } else {
    badge.className = 'badge badge-snoonu';
    valBadge.textContent = "Car Gear Pack Checklist";
  }

  // Ensure state.temporaryMerchPhotos exists
  if (!state.temporaryMerchPhotos) {
    state.temporaryMerchPhotos = {};
  }

  gearSource.forEach(item => {
    // Check if rich object type or primitive boolean or undefined
    const rawVal = activeGear[item];
    let isChecked = true;
    let quantity = 1;
    let photo = '';

    if (rawVal !== undefined) {
      if (typeof rawVal === 'object' && rawVal !== null) {
        isChecked = rawVal.checked !== undefined ? rawVal.checked : true;
        quantity = rawVal.quantity !== undefined ? rawVal.quantity : 1;
        photo = rawVal.photo !== undefined ? rawVal.photo : '';
      } else {
        isChecked = !!rawVal;
      }
    }

    // Capture existing base64 if present so it's not lost when saving
    if (photo) {
      state.temporaryMerchPhotos[item] = photo;
    }

    const hasCategoryPhoto = state.categories && state.categories[item] && state.categories[item].photo;
    grid.innerHTML += `
      <div class="merch-item-card ${isChecked ? '' : 'inactive'}" data-item="${item}" style="border-radius: var(--border-radius-md); box-shadow: var(--card-shadow); border-left: 4px solid ${isChecked ? 'var(--primary-green)' : 'var(--border-color)'};">
        <!-- Checked / Top Header Area -->
        <div class="merch-card-header">
          <input type="checkbox" name="gear-item" class="merch-check" id="merch-check-${item}" value="${item}" ${isChecked ? 'checked' : ''} style="width: 20px; height: 20px; cursor: pointer; accent-color: var(--primary-green); margin-top: 1px; flex-shrink: 0;" onchange="toggleMerchActive('${item}')" />
          <div style="display: flex; flex-direction: column; align-items: flex-start; gap: 2px; flex-grow: 1;">
            <span class="merch-item-title" style="font-weight: 700; color: var(--text-dark); font-size: 13.5px;">${item}</span>
            <div class="merch-item-meta" style="display: flex; flex-wrap: wrap; gap: 6px; align-items: center;">
              <div class="merch-photo-indicator" id="merch-photo-indicator-${item}" style="display: ${photo ? 'flex' : 'none'}; align-items: center; gap: 2px; background: rgba(40, 167, 69, 0.1); color: var(--primary-green); font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px;">
                ✓ Photo Attached
              </div>
              ${hasCategoryPhoto ? `
                <div class="merch-reference-link" style="color: var(--primary-blue); font-size: 10.5px; font-weight: 600; cursor: pointer;" onclick="window.zoomPhoto(state.categories['${item}'].photo)" title="View standard reference photo for ${item}">
                  🔍 Reference Std Card
                </div>
              ` : ''}
            </div>
          </div>
        </div>

        <!-- Settings Area: Only interactive if Checked is active -->
        <div class="merch-controls" id="merch-controls-${item}" style="display: ${isChecked ? 'flex' : 'none'}; align-items: center; justify-content: space-between; gap: 8px; border-top: 1px solid var(--border-color); padding-top: 10px; margin-top: 4px;">
          <!-- Quantity Control with Stepper -->
          <div class="merch-qty-wrapper">
            <span style="font-size: 11px; color: var(--text-muted); font-weight: 700;">Qty:</span>
            <div class="merch-qty-stepper-wrapper">
              <button type="button" class="qty-btn" onclick="window.adjustMerchQty('${item}', -1)">-</button>
              <input type="number" class="merch-qty merch-qty-input" id="merch-qty-${item}" value="${quantity}" min="1" max="99" onchange="window.validateMerchQtyInput(this)" />
              <button type="button" class="qty-btn" onclick="window.adjustMerchQty('${item}', 1)">+</button>
            </div>
          </div>

          <!-- Actions & Photo Preview with trash bin icon -->
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="position: relative;">
              <button type="button" class="merch-upload-btn" onclick="triggerMerchPhotoUpload('${item}')" style="font-weight: 700; background: var(--bg-light); border-radius: 6px; padding: 5px 8px; font-size: 11px;">
                📸 <span id="merch-btn-lbl-${item}">${photo ? 'Change' : 'Upload'}</span>
              </button>
              <input type="file" id="merch-file-${item}" accept="image/*" style="display: none;" onchange="handleMerchPhotoSelect(this, '${item}')" />
            </div>
            
            <!-- Thumbnail preview area styled with absolute X remover -->
            <div id="merch-thumb-${item}" class="merch-thumbnail-preview" style="display: ${photo ? 'block' : 'none'}; width: 32px; height: 32px; border-radius: 6px; position: relative;">
              <img id="merch-img-preview-${item}" src="${photo}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 4px;" referrerPolicy="no-referrer" onclick="window.zoomPhoto(state.temporaryMerchPhotos['${item}'])" title="Click to enlarge" />
              <button type="button" class="merch-thumb-remove-btn" onclick="event.stopPropagation(); window.removeMerchPhoto('${item}')" title="Delete Uploaded Photo">&times;</button>
            </div>
          </div>
        </div>
      </div>
    `;
  });
}

// Global interactive merchandise utility integrations
window.adjustMerchQty = function(item, amount) {
  const input = document.getElementById(`merch-qty-${item}`);
  if (input) {
    let val = parseInt(input.value, 10) || 1;
    val = Math.max(1, Math.min(99, val + amount));
    input.value = val;
  }
};

window.validateMerchQtyInput = function(inputEl) {
  let val = parseInt(inputEl.value, 10);
  if (isNaN(val) || val < 1) val = 1;
  if (val > 99) val = 99;
  inputEl.value = val;
};

window.removeMerchPhoto = function(item) {
  if (state.temporaryMerchPhotos) {
    delete state.temporaryMerchPhotos[item];
  }
  const indicator = document.getElementById(`merch-photo-indicator-${item}`);
  if (indicator) indicator.style.display = 'none';
  
  const label = document.getElementById(`merch-btn-lbl-${item}`);
  if (label) label.textContent = 'Upload';
  
  const thumb = document.getElementById(`merch-thumb-${item}`);
  if (thumb) thumb.style.display = 'none';
  
  const fileInput = document.getElementById(`merch-file-${item}`);
  if (fileInput) fileInput.value = '';
  
  showToast('Photo Removed', `${item} asset image photo removed.`, 'warning');
};

window.toggleMerchActive = function(item) {
  const checkbox = document.getElementById(`merch-check-${item}`);
  const controls = document.getElementById(`merch-controls-${item}`);
  const card = document.querySelector(`.merch-item-card[data-item="${item}"]`);
  if (checkbox) {
    if (controls) {
      controls.style.display = checkbox.checked ? 'flex' : 'none';
    }
    if (card) {
      if (checkbox.checked) {
        card.classList.remove('inactive');
        card.style.borderLeftColor = 'var(--primary-green)';
      } else {
        card.classList.add('inactive');
        card.style.borderLeftColor = 'var(--border-color)';
      }
    }
  }
};

window.triggerMerchPhotoUpload = function(item) {
  const fileInput = document.getElementById(`merch-file-${item}`);
  if (fileInput) {
    fileInput.click();
  }
};

window.handleMerchPhotoSelect = function(inputEl, item) {
  const file = inputEl.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast('File Too Large', 'Please upload images under 5MB.', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const base64Str = e.target.result;
    compressImage(base64Str).then((compressedBase64) => {
      if (!state.temporaryMerchPhotos) {
        state.temporaryMerchPhotos = {};
      }
      state.temporaryMerchPhotos[item] = compressedBase64;
      
      const indicator = document.getElementById(`merch-photo-indicator-${item}`);
      if (indicator) indicator.style.display = 'flex';
      
      const label = document.getElementById(`merch-btn-lbl-${item}`);
      if (label) label.textContent = 'Change';
      
      const thumb = document.getElementById(`merch-thumb-${item}`);
      const imgPreview = document.getElementById(`merch-img-preview-${item}`);
      if (thumb && imgPreview) {
        imgPreview.src = compressedBase64;
        thumb.style.display = 'block';
        // Bind click trigger dynamically
        thumb.onclick = () => window.zoomPhoto(compressedBase64);
      }
      
      showToast('State Attached', `${item} merchandise photo registered offline.`, 'success');
    });
  };
  reader.readAsDataURL(file);
};


/* Local Base64 File Uploader System with Instant Preview */
function setupFileInputs() {
  const fileConfigs = [
    { inputId: 'upload-rider-photo', previewId: 'preview-rider-photo', tag: 'rider' },
    { inputId: 'upload-vehicle-photo', previewId: 'preview-vehicle-photo', tag: 'vehicle' },
    { inputId: 'upload-merch-photo', previewId: 'preview-merch-photo', tag: 'merch' },
    { inputId: 'upload-damage-photo', previewId: 'preview-damage-photo', tag: 'damage' }
  ];

  fileConfigs.forEach(cfg => {
    const inp = document.getElementById(cfg.inputId);
    
    // File inputs change listener
    inp.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        processImageFile(file, cfg.tag);
      }
    });

    // Setup drag-and-drop actions on paren zones
    const zone = inp.closest('.photo-uploader-box');
    
    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.style.borderColor = 'var(--primary-yellow)';
      zone.style.background = 'rgba(255, 193, 7, 0.05)';
    });

    zone.addEventListener('dragleave', (e) => {
      e.preventDefault();
      zone.style.borderColor = '';
      zone.style.background = '';
    });

    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.style.borderColor = '';
      zone.style.background = '';
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        processImageFile(file, cfg.tag);
      } else {
        showToast('Format Issue', 'Please drop static image files only.', 'error');
      }
    });
  });
}

function processImageFile(file, tag) {
  // Enforce typical client constraints (limit photo payloads to avoid LocalStorage overflow)
  if (file.size > 5 * 1024 * 1024) {
    showToast('File Too Large', 'Please compression upload images below 5MB threshold.', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const base64 = e.target.result;
    compressImage(base64).then((compressedBase64) => {
      state.temporaryPhotos[tag] = compressedBase64;
      drawPhotoPreview(tag, compressedBase64);
      showToast('Upload OK', `${tag.toUpperCase()} visual cached successfully.`, 'success');
    });
  };
  reader.readAsDataURL(file);
}

function drawPhotoPreview(tag, base64) {
  const container = document.getElementById(`zone-photo-${tag}`);
  // Clear any existing preview
  const oldPreview = container.querySelector('.photo-preview-element');
  const oldRmv = container.querySelector('.photo-remove-btn');
  if (oldPreview) oldPreview.remove();
  if (oldRmv) oldRmv.remove();

  // Draw image representation
  const imgElem = document.createElement('img');
  imgElem.src = base64;
  imgElem.className = 'uploader-preview-img';

  // Draw delete helper overlay
  const rmvBtn = document.createElement('button');
  rmvBtn.innerHTML = '&times;';
  rmvBtn.type = 'button';
  rmvBtn.className = 'photo-remove-btn';
  rmvBtn.onclick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    state.temporaryPhotos[tag] = '';
    imgElem.remove();
    rmvBtn.remove();
    // clear input
    const input = document.getElementById(`upload-${tag}-photo`);
    if (input) input.value = '';
  };

  container.appendChild(imgElem);
  container.appendChild(rmvBtn);
}

function clearPhotoPreviews() {
  const items = ['rider', 'vehicle', 'merch', 'damage'];
  items.forEach(tag => {
    const container = document.getElementById(`zone-photo-${tag}`);
    const img = container.querySelector('.uploader-preview-img');
    const btn = container.querySelector('.photo-remove-btn');
    if (img) img.remove();
    if (btn) btn.remove();
    // Clear standard file input
    const input = document.getElementById(`upload-${tag}-photo`);
    if (input) input.value = '';
  });
}


/* CRUD triggers and checks */
function handleSaveRiderForm() {
  const form = document.getElementById('rider-entry-form');
  
  // Custom Validation checks
  const company = document.getElementById('field-company').value;
  let idStr = document.getElementById('field-rider-id').value.trim();
  const qidStr = document.getElementById('field-qid').value.trim();
  const name = document.getElementById('field-name').value.trim();
  const phone = document.getElementById('field-phone').value.trim();
  const type = document.getElementById('field-rider-type').value;
  const joiningDate = document.getElementById('field-joining-date').value;
  const merchStatus = document.getElementById('field-merch-status').value;

  // QID is mandatory now (with star). Rider ID is optional (will auto-fill if empty).
  if (!company || !qidStr || !name || !phone || !type || !joiningDate || !merchStatus) {
    showToast('Required Fields', 'A mandatory field marked with (*) is absent.', 'error');
    highlightFormErrors();
    return;
  }

  // Auto-generate Rider ID if left empty
  if (!idStr) {
    const prefix = company === 'Keeta' ? 'KT-' : 'SN-';
    idStr = prefix + Math.floor(1000 + Math.random() * 9000);
    document.getElementById('field-rider-id').value = idStr;
  }

  // Qatar National ID (QID) validator (strictly 11 digits)
  if (!/^\d{11}$/.test(qidStr)) {
    showToast('Invalid QID Format', 'Qatar National ID (QID) must be exactly 11 digits.', 'error');
    document.getElementById('field-qid').style.borderColor = 'var(--primary-red)';
    return;
  } else {
    document.getElementById('field-qid').style.borderColor = '';
  }

  // Duplicate key check for QID (strictly unique across system)
  const duplicateQid = state.riders.some((r, idx) => idx !== state.editingRiderIndex && r.qid === qidStr);
  if (duplicateQid) {
    showToast('QID Collision', `A rider is already registered under QID: ${qidStr}`, 'error');
    document.getElementById('field-qid').style.borderColor = 'var(--primary-red)';
    return;
  }

  // Duplicate key check for Rider ID (strictly unique across system)
  const duplicateId = state.riders.some((r, idx) => idx !== state.editingRiderIndex && r.riderId.toLowerCase() === idStr.toLowerCase());
  if (duplicateId) {
    showToast('ID Collision', `A rider was already registered under identifier: ${idStr}`, 'error');
    document.getElementById('field-rider-id').classList.add('error-border');
    return;
  }

  // Compile checklist map of rich objects containing isChecked, quantity, and photo
  const gearChecks = {};
  const cards = document.querySelectorAll('.merch-item-card');
  cards.forEach(card => {
    const item = card.getAttribute('data-item');
    const checked = card.querySelector('.merch-check').checked;
    const quantity = parseInt(card.querySelector('.merch-qty').value, 10) || 1;
    const photo = (state.temporaryMerchPhotos && state.temporaryMerchPhotos[item]) || '';
    
    gearChecks[item] = {
      checked,
      quantity,
      photo
    };
  });

  const penaltyFld = document.getElementById('field-penalty-amount').value;
  const penalty = penaltyFld ? Math.max(0, parseFloat(penaltyFld)) : 0;

  const dataPayload = {
    company,
    riderId: idStr,
    qid: qidStr,
    name,
    phone,
    riderType: type,
    joiningDate,
    merchStatus,
    collectionDate: document.getElementById('field-collection-date').value,
    returnDate: document.getElementById('field-return-date').value,
    replacementDate: document.getElementById('field-replacement-date').value,
    gear: gearChecks,
    damageDetails: document.getElementById('field-damage-details').value.trim(),
    penaltyAmount: penalty,
    photos: { ...state.temporaryPhotos }
  };

  if (state.editingRiderIndex === -1) {
    // Add Item
    state.riders.push(dataPayload);
    showToast('Success', `Registered ${name} successfully!`, 'success');
  } else {
    // Update Item
    state.riders[state.editingRiderIndex] = dataPayload;
    showToast('Database Synced', `Rider dossier updated.`, 'success');
  }

  // Save changes onto browser
  saveToLocalStorage();
  closeRiderModal();
  clearFormDraft();
  
  // Refresh views
  renderDashboard();
  renderRidersTable();
}

function highlightFormErrors() {
  const reqFields = ['field-company', 'field-qid', 'field-name', 'field-phone', 'field-rider-type', 'field-joining-date'];
  reqFields.forEach(fId => {
    const el = document.getElementById(fId);
    if (el && !el.value) {
      el.style.borderColor = 'var(--primary-red)';
      setTimeout(() => {
        el.style.borderColor = '';
      }, 4000);
    }
  });
}

function saveToLocalStorage() {
  localStorage.setItem('merg_riders_db', JSON.stringify(state.riders));
  localStorage.setItem('merg_categories_db', JSON.stringify(state.categories));
}

// Custom Delete with Confirmation Modal
function openConfirmDeleteModal(originalIndex) {
  state.deleteIndexConfirm = originalIndex;
  document.getElementById('confirm-delete-modal').classList.add('active');
}

function closeConfirmModal() {
  document.getElementById('confirm-delete-modal').classList.remove('active');
  state.deleteIndexConfirm = -1;
}

function handleConfirmedDelete() {
  if (state.deleteIndexConfirm === -1) return;
  const rider = state.riders[state.deleteIndexConfirm];
  
  state.riders.splice(state.deleteIndexConfirm, 1);
  saveToLocalStorage();
  showToast('Removed', `Dossier for ${rider.name} purged from device cache.`, 'warning');
  
  closeConfirmModal();
  renderDashboard();
  renderRidersTable();
}


/* Draft Autosaving Logic */
function setupDraftAutosave() {
  const inputs = ['field-company', 'field-rider-id', 'field-qid', 'field-name', 'field-phone', 'field-rider-type', 'field-joining-date', 'field-merch-status'];
  
  inputs.forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
      // Create a 1 sec debounce to avoid layout lag
      clearTimeout(state.draftAutosaveTimer);
      state.draftAutosaveTimer = setTimeout(autosaveFormDraft, 1000);
    });
  });

  document.getElementById('clear-draft-btn').addEventListener('click', clearFormDraft);
}

function autosaveFormDraft() {
  // Only auto-save if filling a NEW rider form
  if (state.editingRiderIndex !== -1) return;

  const draftData = {
    company: document.getElementById('field-company').value,
    riderId: document.getElementById('field-rider-id').value,
    qid: document.getElementById('field-qid').value,
    name: document.getElementById('field-name').value,
    phone: document.getElementById('field-phone').value,
    riderType: document.getElementById('field-rider-type').value,
    joiningDate: document.getElementById('field-joining-date').value,
    merchStatus: document.getElementById('field-merch-status').value
  };

  localStorage.setItem('merg_rider_form_draft', JSON.stringify(draftData));
}

function checkFormDraftRecovery() {
  const rawDraft = localStorage.getItem('merg_rider_form_draft');
  if (!rawDraft) return;

  const draft = JSON.parse(rawDraft);
  // Only display recover alert if draft is partially filled
  if (draft.name || draft.riderId || draft.phone || draft.qid) {
    const alertBox = document.getElementById('draft-alert-box');
    alertBox.style.display = 'flex';

    // Populate draft entries
    document.getElementById('field-company').value = draft.company || '';
    document.getElementById('field-rider-id').value = draft.riderId || '';
    document.getElementById('field-qid').value = draft.qid || '';
    document.getElementById('field-name').value = draft.name || '';
    document.getElementById('field-phone').value = draft.phone || '';
    document.getElementById('field-rider-type').value = draft.riderType || '';
    document.getElementById('field-joining-date').value = draft.joiningDate || '';
    document.getElementById('field-merch-status').value = draft.merchStatus || 'New Merchandise';

    if (draft.riderType) {
      renderGearCheckboxes(draft.riderType);
    }
  }
}

function clearFormDraft() {
  localStorage.removeItem('merg_rider_form_draft');
  document.getElementById('draft-alert-box').style.display = 'none';
  showToast('Draft Cleared', 'Incomplete draft form purged.', 'warning');
}


/* View Details Dashboard rendering */
function openDetailModal(idx) {
  const rider = state.riders[idx];
  const container = document.getElementById('detail-modal-body-rendered');
  
  // Render gear item state chips
  const allocatedGear = Object.entries(rider.gear);
  const gearChips = allocatedGear.map(([key, val]) => {
    const isChecked = typeof val === 'object' && val !== null ? val.checked : !!val;
    const quantity = typeof val === 'object' && val !== null ? (val.quantity || 1) : 1;
    const photo = typeof val === 'object' && val !== null ? (val.photo || '') : '';

    let photoHtml = '';
    if (isChecked) {
      if (photo) {
        photoHtml = `
          <div style="display:inline-flex; vertical-align:middle; width:22px; height:22px; border-radius:4px; overflow:hidden; border:1px solid rgba(0,0,0,0.15); margin-left:6px; cursor:zoom-in;" onclick="window.zoomPhoto('${photo}')" title="Zoom ${key} unique photo">
            <img src="${photo}" style="width:100%; height:100%; object-fit:cover;" referrerPolicy="no-referrer" />
          </div>
        `;
      } else if (state.categories && state.categories[key] && state.categories[key].photo) {
        const catPhoto = state.categories[key].photo;
        photoHtml = `
          <div style="display:inline-flex; vertical-align:middle; width:22px; height:22px; border-radius:4px; overflow:hidden; border:1px solid rgba(0,0,0,0.15); margin-left:6px; cursor:zoom-in; opacity:0.8;" onclick="window.zoomPhoto('${catPhoto}')" title="Zoom ${key} category master reference">
            <img src="${catPhoto}" style="width:100%; height:100%; object-fit:cover;" referrerPolicy="no-referrer" />
          </div>
        `;
      }
    }

    return `
      <span class="gear-chip" style="display:inline-flex; align-items:center; background-color: ${isChecked ? 'rgba(40,167,69,0.08)' : 'rgba(220,53,69,0.08)'}; border-color: ${isChecked ? 'rgba(40,167,69,0.2)' : 'rgba(220,53,69,0.2)'}; color: ${isChecked ? 'var(--primary-green)' : 'var(--primary-red)'}; padding: 6px 12px; border-radius: 50px; font-weight: 500; font-size: 12px; margin: 4px;">
        ${isChecked ? '✓' : '✗'} ${key} ${isChecked && quantity > 1 ? `<strong style="margin-left:5px; font-weight:700; color:var(--text-dark);">x${quantity}</strong>` : ''}
        ${photoHtml}
      </span>
    `;
  }).join(' ');

  // Images Grid compile
  const galleryItems = [
    { label: 'Rider Profile Picture', b64: rider.photos.rider },
    { label: 'Registered Vehicle Photo', b64: rider.photos.vehicle },
    { label: 'Merchandise Asset Stamp', b64: rider.photos.merch },
    { label: 'Damage Verification Photo', b64: rider.photos.damage }
  ];

  const galleryGrid = galleryItems.map(item => {
    if (item.b64) {
      return `
        <div class="gallery-photo-item" onclick="window.zoomPhoto('${item.b64}')" title="Zoom image">
          <img src="${item.b64}" referrerPolicy="no-referrer" />
          <div class="gallery-photo-label">${item.label}</div>
        </div>
      `;
    } else {
      return `
        <div class="gallery-photo-item" style="display:flex; align-items:center; justify-content:center; border-style:dashed;">
          <span style="font-size:10px; color:var(--text-muted); text-align:center; padding:10px;">${item.label} unset</span>
        </div>
      `;
    }
  }).join(' ');

  const isKeeta = rider.company === 'Keeta';

  container.innerHTML = `
    <div class="detail-preview-header">
      <div class="detail-rider-badge-container">
        ${rider.photos.rider ? `<img src="${rider.photos.rider}" class="detail-rider-avatar" referrerPolicy="no-referrer" />` : `<div class="user-avatar" style="width:65px; height:65px; font-size:18px;">${rider.name.substring(0,2).toUpperCase()}</div>`}
        <div class="detail-rider-title">
          <h2>${rider.name}</h2>
          <p>Unique Rider Tag: <span style="font-family:var(--font-mono); font-weight:700;">${rider.riderId}</span></p>
        </div>
      </div>
      <div>
        <span class="badge ${isKeeta ? 'badge-keeta' : 'badge-snoonu'}" style="font-size: 14px; padding:6px 16px;">${rider.company} Brand Partner</span>
      </div>
    </div>

    <!-- Multi-Column Block -->
    <div class="detail-items-group">
      <div class="detail-block">
        <h4>Phone Contact</h4>
        <p>${rider.phone}</p>
      </div>
      <div class="detail-block">
        <h4>Qatar National ID (QID)</h4>
        <p style="font-family:var(--font-mono); font-weight:600;">${rider.qid || '<span style="color:var(--text-muted); font-style:italic;">Unrecorded</span>'}</p>
      </div>
      <div class="detail-block">
        <h4>Shift Vehicle Fleet</h4>
        <p>${rider.riderType}</p>
      </div>
      <div class="detail-block">
        <h4>Joining Calendar Date</h4>
        <p>${formatDate(rider.joiningDate)}</p>
      </div>
      <div class="detail-block">
        <h4>Allocation Clearance Code</h4>
        <p>${rider.merchStatus}</p>
      </div>
      <div class="detail-block">
        <h4>Allocated Collection Date</h4>
        <p>${rider.collectionDate ? formatDate(rider.collectionDate) : 'Not Logged'}</p>
      </div>
      <div class="detail-block">
        <h4>Expected Return Date</h4>
        <p>${rider.returnDate ? formatDate(rider.returnDate) : 'Ongoing Contract'}</p>
      </div>
      <div class="detail-block" style="grid-column: 1 / -1;">
        <h4>Allocated Asset Packs Inventory Status</h4>
        <div class="gear-chips-flex" style="margin-top:10px;">
          ${gearChips}
        </div>
      </div>
      
      <div class="detail-block" style="grid-column: 1 / -1; background-color:rgba(220,53,69,0.02)">
        <h4 style="color:var(--primary-red);">Equipment damage penalty logs</h4>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-top:6px;">
          <div>
            <p style="font-weight:600; font-size:14px; color:var(--text-dark);">${rider.damageDetails || 'No damages reported.'}</p>
          </div>
          <div>
            <span class="badge badge-red" style="font-size:14px; font-weight:700; padding:4px 14px;">QAR ${rider.penaltyAmount}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Images Stamp Panel -->
    <h3 style="font-size:14px; font-weight: 600; color:var(--text-dark); margin:20px 0 10px;">Dossier Verification Photo Records</h3>
    <div class="images-gallery-row">
      ${galleryGrid}
    </div>
  `;

  // Bind print triggers with this index scope
  document.getElementById('detail-modal-print-id-btn').onclick = () => {
    switchTab('badges');
    document.getElementById('badge-rider-dropdown').value = rider.riderId;
    renderBadgePreview(rider.riderId);
    closeDetailModal();
    printIDBadge(rider.riderId);
  };
  
  document.getElementById('detail-modal-print-receipt-btn').onclick = () => {
    printThermalReceipt(rider);
  };

  document.getElementById('detail-view-modal').classList.add('active');
}

function closeDetailModal() {
  document.getElementById('detail-view-modal').classList.remove('active');
}

window.zoomPhoto = (b64) => {
  const lightbox = document.getElementById('lightbox-overlay');
  const img = document.getElementById('lightbox-image');
  if (lightbox && img) {
    img.src = b64;
    lightbox.style.display = 'flex';
  } else {
    const zoomWin = window.open();
    if (zoomWin) {
      zoomWin.document.write(`<body style="margin:0; background:#000; display:flex; align-items:center; justify-content:center; height:100vh;"><img src="${b64}" style="max-width:100%; max-height:100vh;" /></body>`);
      zoomWin.document.title = "Offline Dossier Zoom";
    }
  }
};


/* PRINT SUITE REPORTS ENGINE */
function setReportType(type) {
  state.activeReportType = type;
  
  // Update selection UI highlight styles
  const rTypes = ['details', 'history', 'damages', 'pending'];
  rTypes.forEach(t => {
    const el = document.getElementById(`report-type-${t}`);
    if (t === type) {
      el.style.transform = 'translateY(-2px)';
      el.style.borderStyle = 'solid';
      el.style.borderColor = 'var(--primary-yellow)';
    } else {
      el.style.transform = '';
      el.style.borderStyle = 'none';
      el.style.borderColor = 'var(--border-color)';
    }
  });

  const titles = {
    'details': 'Rider Detail Listings Report',
    'history': 'Gear Allocation Records Matrices',
    'damages': 'Damaged Merchandise Liabilities Ledger',
    'pending': 'Pending Warehousing Returns Tracker'
  };

  document.getElementById('active-report-title-display').textContent = titles[type];
  renderReportPreview();
}

function renderReportPreview() {
  const rType = state.activeReportType;
  const filterCompany = document.getElementById('report-company-select').value;
  const sheet = document.getElementById('printable-report-sheet');
  const now = new Date();

  // Filter criteria scope in reports
  let riders = state.riders;
  if (filterCompany) {
    riders = riders.filter(r => r.company === filterCompany);
  }

  // Header template block (styled modern print format)
  let html = `
    <div class="printable-report-wrapper">
      <div class="printable-report-header">
        <div class="printable-report-title">
          <h1>Logistic Equipment Audit - Roster Report</h1>
          <p>Global Hub Asset Clearance & Validation Ledger System</p>
          ${filterCompany ? `<span class="badge badge-keeta">${filterCompany} Brand Filter Active</span>` : `All Brands Unified Logs`}
        </div>
        <div class="printable-report-meta">
          <strong>TIMESTAMP:</strong> ${now.toLocaleDateString()} ${now.toLocaleTimeString()}<br />
          <strong>HUB DISPATCHED ID:</strong> DH-DOHA-W01<br />
          <strong>TOTAL ROSTER:</strong> ${riders.length} Riders Active
        </div>
      </div>
  `;

  if (riders.length === 0) {
    html += `
      <div style="text-align: center; padding: 40px; color: var(--text-muted); font-family:var(--font-mono); font-size:13px;">
         ⚠️ Audit reports logs empty. No active rider records matches available.
      </div>
    `;
  } else {
    // Generate specialized structured tables
    if (rType === 'details') {
      html += `
        <table class="printable-report-table">
          <thead>
            <tr>
              <th>Rider ID</th>
              <th>Qatar ID (QID)</th>
              <th>Full Name</th>
              <th>Company Group</th>
              <th>Vehicle Shift Category</th>
              <th>Contact Phone</th>
              <th>Merch Status</th>
              <th>Joining Date</th>
            </tr>
          </thead>
          <tbody>
            ${riders.map(r => `
              <tr>
                <td style="font-family:var(--font-mono); font-weight:700;">${r.riderId}</td>
                <td style="font-family:var(--font-mono);">${r.qid || '<span style="color:var(--text-muted); font-style:italic;">Unrecorded</span>'}</td>
                <td style="font-weight:600;">${r.name}</td>
                <td>${r.company}</td>
                <td>${r.riderType}</td>
                <td>${r.phone}</td>
                <td>${r.merchStatus}</td>
                <td>${formatDate(r.joiningDate)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
    } else if (rType === 'history') {
      html += `
        <p style="font-size:12px; margin-bottom:15px; font-weight:600; color:#555;">Detailed equipment allocation matrix checklists for active shifts partners.</p>
        <table class="printable-report-table">
          <thead>
            <tr>
              <th>Rider ID</th>
              <th>Rider Name</th>
              <th>Vehicle Shift</th>
              <th>Allocated checklists items details checklist</th>
            </tr>
          </thead>
          <tbody>
            ${riders.map(r => {
              const allocated = Object.entries(r.gear)
                .filter(([_, checked]) => checked)
                .map(([item, _]) => item);
              const unallocated = Object.entries(r.gear)
                .filter(([_, checked]) => !checked)
                .map(([item, _]) => item);

              return `
                <tr>
                  <td style="font-family:var(--font-mono); font-weight:700; width:12%;">${r.riderId}</td>
                  <td style="font-weight:600; width:20%;">${r.name}</td>
                  <td style="width:15%;">${r.riderType}</td>
                  <td style="line-height:1.6; font-size: 11px;">
                    <strong style="color:var(--primary-green);">✅ LOADED CHECKLIST:</strong> ${allocated.join(', ') || 'None'}<br />
                    ${unallocated.length > 0 ? `<strong style="color:var(--primary-red);">❌ UNALLOCATED SETS:</strong> ${unallocated.join(', ')}` : ''}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    } else if (rType === 'damages') {
      const fineList = riders.filter(r => r.penaltyAmount > 0);
      const grandTotalPenalty = fineList.reduce((acc, current) => acc + (parseFloat(current.penaltyAmount) || 0), 0);
      
      if (fineList.length === 0) {
        html += `
          <div style="text-align:center; padding:50px; color:var(--text-muted);">
            🎉 Zero reported damages or unpaid penalty logs checked against roster. Clean equipment ledger.
          </div>
        `;
      } else {
        html += `
          <table class="printable-report-table">
            <thead>
              <tr>
                <th>Rider ID</th>
                <th>Rider Name</th>
                <th>Phone Number</th>
                <th>Damage Verification report detail statements</th>
                <th>Accrued Fine Penalty Liabilities (QAR)</th>
              </tr>
            </thead>
            <tbody>
              ${fineList.map(r => `
                <tr>
                  <td style="font-family:var(--font-mono); font-weight:700;">${r.riderId}</td>
                  <td style="font-weight:600;">${r.name}</td>
                  <td>${r.phone}</td>
                  <td style="font-style:italic;">${r.damageDetails || 'Unspecified damage state'}</td>
                  <td style="font-weight:700; color:var(--primary-red); text-align:right; width:15%;">QAR ${r.penaltyAmount.toFixed(2)}</td>
                </tr>
              `).join('')}
              <tr style="background-color:#E2E8F0; font-weight:700; text-transform:uppercase;">
                <td colspan="4" style="text-align:right;">Grand Accumulation Fines Liability:</td>
                <td style="text-align:right; color:var(--primary-red); font-size:11pt;">QAR ${grandTotalPenalty.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        `;
      }
    } else if (rType === 'pending') {
      const returnList = riders.filter(r => r.returnDate !== '');
      if (returnList.length === 0) {
        html += `
          <div style="text-align:center; padding:50px; color:var(--text-muted);">
            ✨ Zero pending warehouse retrieval dates scheduled. Ongoing contract distributions.
          </div>
        `;
      } else {
        html += `
          <table class="printable-report-table">
            <thead>
              <tr>
                <th>Rider ID</th>
                <th>Rider Name</th>
                <th>Company</th>
                <th>Vehicle category</th>
                <th>Collection Date</th>
                <th>Scheduled return Date</th>
                <th>Overdue Status</th>
              </tr>
            </thead>
            <tbody>
              ${returnList.map(r => {
                const nowStamp = new Date();
                const retStamp = new Date(r.returnDate);
                const isOverdue = retStamp < nowStamp;

                return `
                  <tr>
                    <td style="font-family:var(--font-mono); font-weight:700;">${r.riderId}</td>
                    <td style="font-weight:600;">${r.name}</td>
                    <td>${r.company}</td>
                    <td>${r.riderType}</td>
                    <td>${r.collectionDate ? formatDate(r.collectionDate) : 'Not Logged'}</td>
                    <td style="font-weight:600;">${formatDate(r.returnDate)}</td>
                    <td>
                      ${isOverdue ? 
                        `<span style="color:var(--primary-red); font-weight:700; text-transform:uppercase; font-size:9pt;">⏳ OVERDUE BY ${Math.ceil((nowStamp - retStamp) / (1000 * 60 * 60 * 24))} DAYS</span>` : 
                        `<span style="color:var(--primary-green); font-weight:700; text-transform:uppercase; font-size:9pt;">Active Contract</span>`
                      }
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `;
      }
    }
  }

  html += `
      <div style="margin-top:40px; border-top:1.5px dashed #000; padding-top:15px; font-size:9pt; color:#666; display:flex; justify-content:space-between;">
        <span>Verification System Signature Audit Roster logs: dhd-doha-audit-code</span>
        <span>Lead Dispatch Officer Credentials Checklist: 📝 Admin Verified</span>
      </div>
    </div>
  `;

  sheet.innerHTML = html;
}

// Thermal receipt invoice popout logic
function printThermalReceipt(rider) {
  const receiptWin = window.open('', '_blank', 'width=450,height=600');
  if (!receiptWin) {
    showToast('Blocker Triggered', 'Popup blocker aborted print. Please exempt site.', 'warning');
    return;
  }

  const gearMap = Object.entries(rider.gear);
  const now = new Date();

  receiptWin.document.write(`
    <html>
      <head>
        <title>Terminal Asset Receipt - ${rider.riderId}</title>
        <style>
          body { font-family: 'Courier New', monospace; font-size: 11pt; color: #000; padding: 20px; line-height: 1.4; width:360px; margin:0 auto; }
          .center { text-align: center; }
          .divider { border-top: 1px dashed #000; margin: 12px 0; }
          .item-row { display: flex; justify-content: space-between; }
          .bold { font-weight: bold; }
          @media print { body { width: 100%; padding: 0; } }
        </style>
      </head>
      <body onload="window.print(); window.close();">
        <div class="center">
          <h3>KEETA & SNOONU HUB</h3>
          <p>LOGISTICS ASSET AUDIT STAMP</p>
          <p>DOHA WAREHOUSE DEPOT #01</p>
        </div>
        <div class="divider"></div>
        <div class="item-row"><span class="bold">RIDER ID:</span> <span>${rider.riderId}</span></div>
        <div class="item-row"><span class="bold">FULL NAME:</span> <span>${rider.name}</span></div>
        <div class="item-row"><span class="bold">BRAND CO:</span> <span>${rider.company}</span></div>
        <div class="item-row"><span class="bold">VEHICLE:</span> <span>${rider.riderType}</span></div>
        <div class="divider"></div>
        
        <div class="bold" style="margin-bottom:6px;">ALLOCATED INVENTORY CHECKLIST:</div>
        ${gearMap.map(([tag, val]) => {
          const isChecked = typeof val === 'object' && val !== null ? val.checked : !!val;
          const quantity = typeof val === 'object' && val !== null ? (val.quantity || 1) : 1;
          return `
            <div class="item-row">
              <span>[${isChecked ? '✓' : ' '}] ${tag} ${isChecked && quantity > 1 ? `(x${quantity})` : ''}</span>
              <span>${isChecked ? 'ALLOCATED' : 'NOT SUPPLIED'}</span>
            </div>
          `;
        }).join('')}

        <div class="divider"></div>
        <div class="item-row"><span class="bold">DAMAGE PENALTY:</span> <span>QAR ${rider.penaltyAmount.toFixed(2)}</span></div>
        <div class="bold" style="margin-top:6px;">DAMAGE LOG DETAILS:</div>
        <p style="font-size:10pt; margin:4px 0 0; font-style:italic;">${rider.damageDetails || 'None'}</p>
        
        <div class="divider"></div>
        <div class="center" style="font-size:9pt; margin-top:30px;">
          <p>TIMESTAMP: ${now.toLocaleString()}</p>
          <p>Thank you for ensuring visual safety checks!</p>
          <p>⭐⭐⭐⭐⭐</p>
        </div>
      </body>
    </html>
  `);
  receiptWin.document.close();
}

// Standalone PVC Card / ID Card Generator Popout (Avoids sandboxed iframe print blocks)
function printIDBadge(riderId) {
  const rider = state.riders.find(r => r.riderId === riderId);
  if (!rider) {
    showToast('Lookup Failed', 'Please register or select a valid rider first.', 'error');
    return;
  }

  const badgeWin = window.open('', '_blank', 'width=600,height=450');
  if (!badgeWin) {
    showToast('Blocker Triggered', 'Popup blocker aborted print. Please exempt site.', 'warning');
    return;
  }

  const isKeeta = rider.company === 'Keeta';

  // Base64 or fallback avatar icon
  const imgUrl = rider.photos.rider || '';
  let imgHtml = '';
  if (imgUrl) {
    imgHtml = `<img src="${imgUrl}" class="photo" referrerPolicy="no-referrer" />`;
  } else {
    imgHtml = `
      <div class="photo" style="display:flex; align-items:center; justify-content:center; background:#E2E8F0;">
        <svg viewBox="0 0 24 24" fill="none" stroke="#6C757D" stroke-width="1.5" style="width:34px; height:34px;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
      </div>
    `;
  }

  badgeWin.document.write(`
    <html>
      <head>
        <title>Print ID Badge - ${rider.name}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;700&display=swap');
          
          body {
            margin: 0;
            padding: 0;
            background: #ffffff;
            font-family: 'Inter', sans-serif;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
          }

          .badge-card {
            width: 3.375in;
            height: 2.125in;
            border-radius: 12px;
            overflow: hidden;
            position: relative;
            background: #ffffff;
            color: #1A1D20;
            border: 1px solid rgba(0,0,0,0.15);
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            page-break-inside: avoid;
          }

          .header-bar {
            height: 48px;
            background: linear-gradient(135deg, #1A1D20 0%, #0B0C0E 100%);
            border-bottom: 3.5px solid #FFC107;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 14px;
            color: #FFFFFF;
            box-sizing: border-box;
          }

          .brand {
            font-weight: 700;
            font-size: 13px;
            letter-spacing: -0.3px;
          }

          .brand span {
            color: #28A745;
          }

          .type-lbl {
            font-family: 'JetBrains Mono', monospace;
            font-size: 9px;
            background-color: #FFC107;
            color: #1A1D20;
            padding: 2px 7px;
            border-radius: 50px;
            font-weight: 700;
            text-transform: uppercase;
          }

          .body-panel {
            display: flex;
            padding: 12px;
            gap: 12px;
            height: calc(100% - 48px);
            box-sizing: border-box;
          }

          .left-sec {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 5px;
            flex-shrink: 0;
          }

          .photo {
            width: 68px;
            height: 68px;
            border-radius: 8px;
            object-fit: cover;
            border: 1.5px solid #E1E8ED;
            background: #F1F5F9;
          }

          .company-tag {
            font-size: 8px;
            font-weight: 700;
            text-transform: uppercase;
            padding: 1px 6px;
            border-radius: 50px;
          }

          .company-tag.keeta {
            background-color: rgba(255, 193, 7, 0.15);
            color: #A07000;
          }

          .company-tag.snoonu {
            background-color: rgba(40, 167, 69, 0.15);
            color: #28A745;
          }

          .right-sec {
            display: flex;
            flex-direction: column;
            justify-content: center;
            flex-grow: 1;
            min-width: 0;
          }

          .field-box {
            margin-bottom: 4px;
          }

          .field-box label {
            font-size: 7px;
            color: #8899A6;
            text-transform: uppercase;
            font-weight: 600;
            margin-bottom: 1px;
            display: block;
          }

          .field-box span {
            font-size: 11px;
            font-weight: 700;
            color: #1A1D20;
            display: block;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .field-box.small-fld span {
            font-weight: 600;
            font-size: 9px;
            color: #4A5568;
          }

          .right-foot {
            display: flex;
            justify-content: space-between;
            margin-top: 1px;
          }

          .watermark {
            position: absolute;
            bottom: 10px;
            right: 10px;
            width: 44px;
            height: 44px;
            opacity: 0.12;
            pointer-events: none;
          }

          @media print {
            body {
              background: none;
              height: auto;
            }
            .badge-card {
              border: none;
              box-shadow: none;
              margin: 0;
            }
          }
        </style>
      </head>
      <body onload="window.print(); window.close();">
        <div class="badge-card">
          <div class="header-bar">
            <div class="brand">${rider.company} <span>Partner</span></div>
            <div class="type-lbl">${rider.riderId}</div>
          </div>
          
          <div class="body-panel">
            <div class="left-sec">
              ${imgHtml}
              <span class="company-tag ${isKeeta ? 'keeta' : 'snoonu'}">${rider.company} HUB</span>
            </div>
            
            <div class="right-sec">
              <div class="field-box">
                <label>Full Identity Partner</label>
                <span>${rider.name}</span>
              </div>
              
              <div class="field-box">
                <label>Contact Phone</label>
                <span style="font-size:10px;">${rider.phone}</span>
              </div>

              <div class="right-foot">
                <div class="field-box small-fld">
                  <label>Vehicle Shift</label>
                  <span>${rider.riderType}</span>
                </div>
                <div class="field-box small-fld" style="text-align:right;">
                  <label>Issued Stamp</label>
                  <span>${rider.joiningDate}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="watermark">
            <svg viewBox="0 0 24 24" fill="none" stroke="#28A745" stroke-width="1" style="width:100%; height:100%;">
              <polygon points="12 22 2 12 12 2 22 12"></polygon>
            </svg>
          </div>
        </div>
      </body>
    </html>
  `);
  badgeWin.document.close();
  showToast('Printing Standard ID', `Sent badge data popout for ${rider.name} successfully.`, 'success');
}


/* CR80 Standard Rider ID Card Module */
function initBadgeGenerator() {
  const dropdown = document.getElementById('badge-rider-dropdown');
  const riders = state.riders;
  dropdown.innerHTML = '';

  if (riders.length === 0) {
    dropdown.innerHTML = `<option value="">No Active Roster Available</option>`;
    document.getElementById('badge-cr80-rendered').innerHTML = `
      <div style="color:var(--text-muted); font-size:13px; text-align:center; padding:100px 20px;">
         ⚠️ Roster listings empty. Register a rider first to view badging previews.
      </div>
    `;
    return;
  }

  riders.forEach(r => {
    dropdown.innerHTML += `<option value="${r.riderId}">${r.name} (${r.riderId})</option>`;
  });

  // Default to picking initial rider
  renderBadgePreview(riders[0].riderId);
}

function renderBadgePreview(riderId) {
  const rider = state.riders.find(r => r.riderId === riderId);
  const container = document.getElementById('badge-cr80-rendered');
  if (!rider) return;

  const isKeeta = rider.company === 'Keeta';

  // Quick fallback geometric SVG profile if Base64 photo is absent
  let photoSnippet = rider.photos.rider ? 
    `<img src="${rider.photos.rider}" class="idcard-photo" referrerPolicy="no-referrer" />` : 
    `<div class="idcard-photo" style="display:flex; align-items:center; justify-content:center; background:#E2E8F0;">
       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width:38px; height:38px; color:var(--text-muted);"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
     </div>`;

  container.innerHTML = `
    <div class="idcard-header-bar">
      <div class="idcard-brand">${rider.company} <span>Partner</span></div>
      <div class="idcard-type-lbl">${rider.riderId}</div>
    </div>
    
    <div class="idcard-body-panel">
      <div class="idcard-left">
        ${photoSnippet}
        <span class="idcard-company-tag ${isKeeta ? 'keeta' : 'snoonu'}">${rider.company} HUB</span>
      </div>
      
      <div class="idcard-right">
        <div class="idcard-field-box">
          <label>Full Identity Partner</label>
          <span>${rider.name}</span>
        </div>
        
        <div class="idcard-field-box">
          <label>Contact Phone</label>
          <span style="font-size:11px; font-weight:600;">${rider.phone}</span>
        </div>

        <div class="idcard-right-foot">
          <div class="idcard-field-box small-fld">
            <label>Vehicle Shift</label>
            <span>${rider.riderType}</span>
          </div>
          <div class="idcard-field-box small-fld" style="text-align:right;">
            <label>Issued Stamp</label>
            <span>${formatDate(rider.joiningDate)}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Security Hologram Seal Icon Overlay -->
    <div class="idcard-watermark">
      <svg viewBox="0 0 24 24" fill="none" stroke="#28A745" stroke-width="1" style="width:100%; height:100%;">
        <polygon points="12 22 2 12 12 2 22 12"></polygon>
      </svg>
    </div>
  `;
}


/* Storage Operations sync rules (Backup & Sync) */
function updateBackupStatusPanel() {
  const riders = state.riders;
  const rawData = JSON.stringify(riders);
  
  // Calculate raw metrics
  document.getElementById('debug-key-count').textContent = '1 Database item';
  document.getElementById('debug-rider-count').textContent = `${riders.length} Dossiers`;
  
  const totalB = new Blob([rawData]).size;
  document.getElementById('debug-bytes-allocated').textContent = `${(totalB / 1024).toFixed(2)} KB`;
}

function handleDownloadBackup() {
  const riders = state.riders;
  const backupFormat = {
    system: 'Delivery Rider Merchandise System',
    timestamp: new Date().toISOString(),
    records: riders
  };

  const fileString = JSON.stringify(backupFormat, null, 2);
  const blob = new Blob([fileString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `Logistics_Asset_Backup_${new Date().toISOString().substring(0,10)}.json`;
  anchor.click();
  
  showToast('Database Exported', 'A physical JSON copy of the configuration downloaded.', 'success');
  URL.revokeObjectURL(url);
}

async function handleExportSingleFileApp() {
  try {
    showToast('Compiling Standalone App...', 'Generating a 100% self-contained portable HTML console with active data preloaded...', 'warning');

    // Fetch index.html template
    const htmlRes = await fetch('./index.html');
    if (!htmlRes.ok) throw new Error('Could not retrieve base HTML template.');
    let htmlText = await htmlRes.text();

    // Fetch style.css
    const cssRes = await fetch('./style.css');
    if (!cssRes.ok) throw new Error('Could not retrieve application stylesheet.');
    const cssText = await cssRes.text();

    // Fetch script.js
    const jsRes = await fetch('./script.js');
    if (!jsRes.ok) throw new Error('Could not retrieve active JavaScript engine.');
    let jsText = await jsRes.text();

    // Serialize database payloads for preloading
    const ridersData = JSON.stringify(state.riders || []);
    const categoriesData = JSON.stringify(state.categories || {});

    // Construct persistent bootstrap sequence
    const bootstrapData = `
      // Standalone Offline Bootstrap - Preloaded local dataset
      (function() {
        try {
          localStorage.setItem('merg_riders_db', JSON.stringify(${ridersData}));
          localStorage.setItem('merg_categories_db', JSON.stringify(${categoriesData}));
        } catch(e) {
          console.error("Bootstrap local storage load failure (quota or disabled cookies):", e);
        }
      })();
    `;

    // Inline stylesheet
    htmlText = htmlText.replace(
      '<link rel="stylesheet" href="./style.css" />',
      `<style>\n${cssText}\n</style>`
    );

    // Inline Javascript engine alongside bootstrap sequence
    htmlText = htmlText.replace(
      '<script src="./script.js" type="module"></script>',
      `<script type="module">\n${bootstrapData}\n${jsText}\n</script>`
    );

    // Prompt user to save the dynamic file
    const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `Logistics_Rider_Portal_Portable_${new Date().toISOString().substring(0,10)}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);

    showToast('Export Completed', 'Standalone Single-File System ready to run completely offline!', 'success');
  } catch (err) {
    console.error("Standalone Compilation Failed:", err);
    showToast('Export Failed', `Error compiling portal system: ${err.message}`, 'error');
  }
}

function handleRestoreBackup() {
  const input = document.getElementById('restore-file-input');
  const file = input.files[0];
  
  if (!file) {
    showToast('No Selected File', 'Please choose a physical .json backup file first.', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      if (data.system !== 'Delivery Rider Merchandise System' || !Array.isArray(data.records)) {
        throw new Error('Database structure mismatched schema rules.');
      }

      state.riders = data.records;
      saveToLocalStorage();
      showToast('Database Restored', `Restored ${data.records.length} rider listings.`, 'success');
      
      // refresh
      renderDashboard();
      renderRidersTable();
      initBadgeGenerator();
      updateBackupStatusPanel();
      
      // Reset input
      input.value = '';
    } catch (err) {
      showToast('Format Fault', `Restoration failed: ${err.message}`, 'error');
    }
  };
  reader.readAsText(file);
}

function handleReloadDemoData() {
  state.riders = [...DEFAULT_SEED_DATA];
  saveToLocalStorage();
  showToast('Sample Loaded', 'Roster refreshed with default logs.', 'success');
  
  renderDashboard();
  renderRidersTable();
  initBadgeGenerator();
  updateBackupStatusPanel();
}

function handleFactoryReset() {
  if (confirm("Reset caution! Purge all LocalStorage records and return system back to sterile configurations? This cannot be undone.")) {
    localStorage.removeItem('merg_riders_db');
    localStorage.removeItem('merg_rider_form_draft');
    initLocalStorage();
    
    showToast('System Wiped', 'Factory reset completed with default records.', 'warning');
    renderDashboard();
    renderRidersTable();
    initBadgeGenerator();
    updateBackupStatusPanel();
  }
}

function handleClearRosterRecords() {
  if (confirm("DANGER! This will completely delete ALL logistics rider documentation registers, replacement logs, and base64 inspection photos from this device. Your system will become a completely clean blank roster. This cannot be undone! Are you absolutely sure?")) {
    state.riders = [];
    localStorage.setItem('merg_riders_db', JSON.stringify([]));
    localStorage.removeItem('merg_rider_form_draft');
    
    showToast('Roster Purged', 'All active listings and portfolio records deleted successfully!', 'warning');
    renderDashboard();
    renderRidersTable();
    initBadgeGenerator();
    updateBackupStatusPanel();
  }
}


/* Helper Visual Utilities */
function formatDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  // returns nicely readable layout
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Visual Alert System
function showToast(title, subtitle, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'warning' ? 'toast-warning' : ''}`;

  // SVG selector based on category type
  let iconSvg = '';
  if (type === 'success') {
    iconSvg = `<svg class="toast-icon-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  } else if (type === 'error') {
    iconSvg = `<svg class="toast-icon-error" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
  } else if (type === 'warning') {
    iconSvg = `<svg class="toast-icon-warning" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:18px;height:18px;"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`;
  }

  toast.innerHTML = `
    <div class="toast-icon">${iconSvg}</div>
    <div class="toast-content-box">
      <div class="toast-title-text">${title}</div>
      <div class="toast-subtitle-text">${subtitle}</div>
    </div>
    <button class="toast-close-btn" onclick="this.closest('.toast').remove()">&times;</button>
  `;

  container.appendChild(toast);

  // Self dismissal
  setTimeout(() => {
    toast.classList.add('toast-hide');
    setTimeout(() => {
      toast.remove();
    }, 400);
  }, 4500);
}


/* ------------------------------------------------------------- */
/* ADDITIONAL UTILITIES FOR EXCEL EXPORT AND CSV BULK PROCESSING */
/* ------------------------------------------------------------- */

// Download starter CSV template layout
function downloadCSVTemplate() {
  const headers = "company,riderId,qid,name,phone,riderType,joiningDate,merchStatus,collectionDate,returnDate,replacementDate,damageDetails,penaltyAmount\n";
  const rows = [
    "Keeta,KT-7080,29633481920,Ahmed Al-Kuwari,+974 5512 3456,Bike Rider,2026-03-10,New Merchandise,2026-03-10,,,No damage,0",
    "Snoonu,SN-4490,29837490212,Fatima Al-Thani,+974 6611 7788,Bike Rider,2026-02-15,Replace Merchandise,2026-02-15,,2026-05-23,scratched thermal bag,120",
    "Keeta,KT-3012,28549837201,Michael Scott,+974 3345 8901,Car Driver,2026-01-05,Old Merchandise,2026-01-05,,,No damage,0"
  ];
  const fileContent = headers + rows.join("\n");
  const blob = new Blob([fileContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", "take_me_group_riders_import_template.csv");
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('Downloaded', 'CSV Template downloaded onto your device.', 'success');
}

// Inject demo dataset in the text box for dry running
function loadCSVDemoData() {
  const sample = "company,riderId,qid,name,phone,riderType,joiningDate,merchStatus,collectionDate,returnDate,replacementDate,damageDetails,penaltyAmount\n" +
                 "Keeta,KT-1002,29300481234,Abdullah Al-Sulaiti,+974 5512 0099,Bike Rider,2026-05-01,New Merchandise,2026-05-01,,,Clear,0\n" +
                 "Snoonu,SN-8090,29511948271,Nasser Al-Khelaifi,+974 6699 1100,Bike Rider,2026-04-20,Replace Merchandise,2026-04-20,,2026-05-23,Damaged gloves and t-shirt,75\n" +
                 "Keeta,KT-2250,29122384910,George Clooney,+974 3322 1100,Car Driver,2026-05-12,Old Merchandise,2026-05-12,,,Clear,0";
  document.getElementById('csv-paste-textarea').value = sample;
  showToast('Sample Ready', 'Loaded sample records in textarea below!', 'success');
}

// Read selected CSV file into active clipboard viewport
function handleCSVFileSelected(file) {
  const statusInfo = document.getElementById('csv-file-status-info');
  if (!file) {
    statusInfo.style.display = 'none';
    return;
  }
  const reader = new FileReader();
  reader.onload = function(e) {
    document.getElementById('csv-paste-textarea').value = e.target.result;
    statusInfo.textContent = `Selected: ${file.name} (${(file.size / 1024).toFixed(1)} KB) - loaded successfully!`;
    statusInfo.style.display = 'block';
    showToast('Loaded', 'File lines loaded into textarea!', 'success');
  };
  reader.readAsText(file);
}

// Parse text list, resolve objects, push state changes
function handleCSVImportAction() {
  const text = document.getElementById('csv-paste-textarea').value.trim();
  if (!text) {
    showToast('Data Expected', 'Please paste CSV rows or upload a CSV file first.', 'error');
    return;
  }

  const resolveDuplicates = document.getElementById('csv-resolve-duplicates-checkbox').checked;
  const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length === 0) {
    showToast('Empty Document', 'No data rows detected inside the import payload.', 'error');
    return;
  }

  // Parse headers
  let startIdx = 0;
  let headers = ["company", "riderid", "qid", "name", "phone", "ridertype", "joiningdate", "merchstatus", "collectiondate", "returndate", "replacementdate", "damagedetails", "penaltyamount"];
  
  if (lines[0].toLowerCase().includes('riderid') || lines[0].toLowerCase().includes('company') || lines[0].toLowerCase().includes('name') || lines[0].toLowerCase().includes('qid')) {
    // Has header line
    headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/^"|"$/g, ''));
    startIdx = 1;
  }

  let importedCount = 0;
  let skippedCount = 0;
  let updatedCount = 0;

  for (let i = startIdx; i < lines.length; i++) {
    const row = lines[i];
    // Parsing CSV with quotes consideration
    const cols = [];
    let cur = '';
    let insideQuote = false;
    for (let c = 0; c < row.length; c++) {
      const char = row[c];
      if (char === '"' || char === "'") {
        insideQuote = !insideQuote;
      } else if (char === ',' && !insideQuote) {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += char;
      }
    }
    cols.push(cur.trim());

    // Pull values securely by header title identification
    const getValueByHeader = (hName, defaultVal = '') => {
      const idx = headers.indexOf(hName.toLowerCase());
      if (idx !== -1 && cols[idx] !== undefined) {
         return cols[idx].replace(/^["']|["']$/g, '');
      }
      return defaultVal;
    };

    const company = getValueByHeader('company', 'Keeta');
    const riderId = getValueByHeader('riderId', '');
    const qid = getValueByHeader('qid', '');
    const name = getValueByHeader('name', '');
    const phone = getValueByHeader('phone', '');
    const riderType = getValueByHeader('riderType', 'Bike Rider');
    const joiningDate = getValueByHeader('joiningDate', new Date().toISOString().split('T')[0]);
    const merchStatus = getValueByHeader('merchStatus', 'New Merchandise');
    const collectionDate = getValueByHeader('collectionDate', joiningDate);
    const returnDate = getValueByHeader('returnDate', '');
    const replacementDate = getValueByHeader('replacementDate', '');
    const damageDetails = getValueByHeader('damageDetails', '');
    const penaltyAmount = Number(getValueByHeader('penaltyAmount', '0')) || 0;

    if (!riderId || !name) {
      skippedCount++;
      continue;
    }

    // Default Gear sets based on RiderType
    const defaultGear = riderType === 'Car Driver' ? {
      'T-shirt': true,
      'Trouser': true,
      'Small Thermal Bag': true,
      'Big Thermal Bag': true
    } : {
      'T-shirt': true,
      'Trouser': true,
      'Helmet': true,
      'Knee Guard': true,
      'Elbow Guard': true,
      'Chest Guard': false,
      'Hand Gloves': true,
      'Small Thermal Bag': true,
      'Big Thermal Bag': true,
      'Delivery Box': true
    };

    const riderObject = {
      company,
      riderId,
      qid,
      name,
      phone,
      riderType,
      joiningDate,
      merchStatus,
      collectionDate,
      returnDate,
      replacementDate,
      gear: defaultGear,
      damageDetails,
      penaltyAmount,
      photos: {
        rider: '',
        vehicle: '',
        merch: '',
        damage: ''
      }
    };

    const duplicateIndex = state.riders.findIndex(r => r.riderId.toLowerCase() === riderId.toLowerCase());
    if (duplicateIndex !== -1) {
      if (resolveDuplicates) {
        state.riders[duplicateIndex] = riderObject;
        updatedCount++;
      } else {
        skippedCount++;
      }
    } else {
      state.riders.push(riderObject);
      importedCount++;
    }
  }

  // Reflush to systems local DB
  saveToLocalStorage();

  // Shut popup back drop modal
  document.getElementById('csv-import-modal').classList.remove('active');

  // Trigger global reactive updates
  renderDashboard();
  renderRidersTable();
  initBadgeGenerator();
  updateBackupStatusPanel();

  // Show report
  let msg = `Successfully loaded ${importedCount} portfolio entries.`;
  if (updatedCount > 0) msg += ` Overwrote ${updatedCount} duplicates.`;
  if (skippedCount > 0) msg += ` Ignored ${skippedCount} lines due to formatting/duplicates.`;
  showToast('Bulk Import Completed', msg, 'success');
}

// Generate filtered CSV and download
function exportReportToCSVFile() {
  const rType = state.activeReportType;
  const filterCompany = document.getElementById('report-company-select').value;
  let riders = state.riders;
  if (filterCompany) {
    riders = riders.filter(r => r.company === filterCompany);
  }

  let headers = 'Rider ID,Qatar ID (QID),Company,Name,Phone,Rider Type,Joining Date,Merch Status,Penalty Amount\n';
  let rows = riders.map(r => {
    return `"${r.riderId}","${r.qid || ''}","${r.company}","${r.name}","${r.phone}","${r.riderType}","${r.joiningDate}","${r.merchStatus}","QAR ${r.penaltyAmount}"`;
  });

  if (rType === 'damages') {
    headers = 'Rider ID,Company,Name,Rider Type,Penalty Amount,Damage Details\n';
    rows = riders.filter(r => r.penaltyAmount > 0).map(r => {
      return `"${r.riderId}","${r.company}","${r.name}","${r.riderType}","QAR ${r.penaltyAmount}","${(r.damageDetails || '').replace(/"/g, '""')}"`;
    });
  } else if (rType === 'pending') {
    headers = 'Rider ID,Company,Name,Rider Type,Replacement Due,Merch Status\n';
    rows = riders.filter(r => r.replacementDate || r.merchStatus === 'Replace Merchandise').map(r => {
      return `"${r.riderId}","${r.company}","${r.name}","${r.riderType}","${r.replacementDate || 'N/A'}","${r.merchStatus}"`;
    });
  }

  const csvContent = headers + rows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Take_Me_Group_Report_${rType.toUpperCase()}_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('Export Successful', `Downloaded ${rType} report CSV spreadsheet successfully!`, 'success');
}

// Generate styled export HTML for printing
function exportReportToHTMLFile() {
  const reportElement = document.getElementById('printable-report-sheet');
  if (!reportElement) {
    showToast('Report Void', 'Render report visual contents first.', 'error');
    return;
  }
  const rType = state.activeReportType;
  const reportHTML = reportElement.innerHTML;
  
  const fullDocument = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>Take Me Group Merchandise - Audit Report (${rType.toUpperCase()})</title>
  <style>
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #ffffff;
      color: #1a1d20;
      padding: 40px;
      margin: 0;
    }
    .printable-report-wrapper {
      max-width: 900px;
      margin: 0 auto;
    }
    .printable-report-header {
      border-bottom: 2px solid #1a1d20;
      padding-bottom: 15px;
      margin-bottom: 30px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .printable-report-title h1 {
      font-size: 24px;
      font-weight: 700;
      margin: 0 0 6px 0;
      text-transform: uppercase;
      color: #111;
      letter-spacing: -0.5px;
    }
    .printable-report-title p {
      font-size: 13px;
      color: #555;
      margin: 0;
    }
    .printable-report-meta {
      text-align: right;
      font-size: 11px;
      line-height: 1.6;
      color: #444;
    }
    .printable-report-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 25px;
    }
    .printable-report-table th {
      background-color: #f1f5f9;
      border: 1px solid #cbd5e1;
      padding: 12px;
      font-size: 12px;
      font-weight: 600;
      text-align: left;
    }
    .printable-report-table td {
      border: 1px solid #cbd5e1;
      padding: 12px;
      font-size: 12px;
    }
    .printable-report-table tr:nth-child(even) td {
      background-color: #f8fafc;
    }
    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      line-height: 1;
    }
    .badge-blue { background-color: #e0f2fe; color: #0369a1; }
    .badge-green { background-color: #dcfce7; color: #15803d; }
    .badge-red { background-color: #fee2e2; color: #b91c1c; }
    .badge-keeta { background-color: rgba(255,193,7,0.15); color: #b45309; }
    .print-button-dock {
      background: #f1f5f9;
      padding: 15px;
      text-align: center;
      margin-bottom: 25px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }
    .btn {
      background: #007bff;
      color: white;
      border: none;
      padding: 10px 20px;
      font-size: 14px;
      font-weight: 600;
      border-radius: 6px;
      cursor: pointer;
    }
    .btn:hover { background: #0056b3; }
    @media print {
      .print-button-dock { display: none; }
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="print-button-dock">
    <p style="margin: 0 0 10px 0; font-size: 13px; font-weight: 500;">💡 Standalone Printable File Loaded! Click below to print or save as PDF perfectly without iframe sandbox blocks.</p>
    <button class="btn" onclick="window.print()">🖨️ Print / Save to PDF</button>
  </div>
  <div class="printable-report-wrapper">
    ${reportHTML}
  </div>
</body>
</html>`;

  const blob = new Blob([fullDocument], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Take_Me_Group_Print_Report_${rType.toUpperCase()}.html`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('Offline Export Ready', 'Standalone printable file downloaded successfully!', 'success');
}

// ============================================
// MERCHANDISE CATEGORIES MANAGEMENT ENGINE 
// ============================================

window.triggerCategoryPhotoUpload = function(name) {
  const fileInput = document.getElementById(`category-file-${name}`);
  if (fileInput) fileInput.click();
};

window.handleCategoryPhotoSelect = function(inputEl, name) {
  const file = inputEl.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    showToast('File Too Large', 'Please upload images under 5MB.', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    const base64Str = e.target.result;
    compressImage(base64Str).then((compressedBase64) => {
      if (!state.categories) state.categories = {};
      if (state.categories[name]) {
        state.categories[name].photo = compressedBase64;
        saveToLocalStorage();
        renderCategoriesTab();
        showToast('Photo Synchronized', `Master reference photo updated for ${name}.`, 'success');
      }
    });
  };
  reader.readAsDataURL(file);
};

window.openCategoryEditModal = function(name) {
  state.editingCategoryName = name;
  state.temporaryCategoryPhoto = '';
  
  const title = document.getElementById('category-modal-title');
  const nameInput = document.getElementById('cat-field-name');
  const costInput = document.getElementById('cat-field-cost');
  const descInput = document.getElementById('cat-field-description');
  const applyBike = document.getElementById('cat-apply-bike');
  const applyCar = document.getElementById('cat-apply-car');
  
  const preview = document.getElementById('preview-category-photo');
  preview.style.display = 'none';
  preview.innerHTML = '';
  
  if (name === null) {
    title.textContent = "Add Custom Merchandise Category";
    nameInput.disabled = false;
    nameInput.value = '';
    costInput.value = '';
    descInput.value = '';
    applyBike.checked = true;
    applyCar.checked = true;
  } else {
    const cat = state.categories[name];
    title.textContent = `Edit Category: ${name}`;
    nameInput.value = name;
    nameInput.disabled = true; // Key name cannot be altered for safety
    costInput.value = cat.cost || 0;
    descInput.value = cat.description || '';
    applyBike.checked = cat.appliesTo ? cat.appliesTo.includes('Bike Rider') : false;
    applyCar.checked = cat.appliesTo ? cat.appliesTo.includes('Car Driver') : false;
    
    if (cat.photo) {
      state.temporaryCategoryPhoto = cat.photo;
      drawCategoryPhotoPreview(cat.photo);
    }
  }
  
  document.getElementById('category-form-modal').classList.add('active');
};

window.closeCategoryModal = function() {
  document.getElementById('category-form-modal').classList.remove('active');
};

function drawCategoryPhotoPreview(base64) {
  const preview = document.getElementById('preview-category-photo');
  if (preview) {
    preview.innerHTML = `<img src="${base64}" style="width:100%; height:100%; object-fit:cover;" referrerPolicy="no-referrer" />`;
    preview.style.display = 'flex';
  }
}

function handleSaveCategoryForm() {
  const nameInput = document.getElementById('cat-field-name');
  const costInput = document.getElementById('cat-field-cost');
  const descInput = document.getElementById('cat-field-description');
  const applyBike = document.getElementById('cat-apply-bike');
  const applyCar = document.getElementById('cat-apply-car');

  const nameVal = nameInput.value.trim();
  const costVal = parseInt(costInput.value, 10) || 0;
  const descVal = descInput.value.trim();

  if (!nameVal) {
    showToast('Missing Field', 'Please provide a Category Name.', 'error');
    nameInput.focus();
    return;
  }

  const apps = [];
  if (applyBike.checked) apps.push('Bike Rider');
  if (applyCar.checked) apps.push('Car Driver');

  if (apps.length === 0) {
    showToast('Validation Error', 'Category must apply to at least one Shift type.', 'error');
    return;
  }

  if (!state.categories) {
    state.categories = { ...DEFAULT_CATEGORIES_DATA };
  }

  if (state.editingCategoryName === null) {
    if (state.categories[nameVal]) {
      showToast('Collision Error', `A category named "${nameVal}" already exists.`, 'error');
      nameInput.focus();
      return;
    }
    
    state.categories[nameVal] = {
      description: descVal,
      cost: costVal,
      photo: state.temporaryCategoryPhoto || '',
      appliesTo: apps
    };
    showToast('Created', `Custom merchandise category "${nameVal}" registered.`, 'success');
  } else {
    const originalName = state.editingCategoryName;
    if (state.categories[originalName]) {
      state.categories[originalName].cost = costVal;
      state.categories[originalName].description = descVal;
      state.categories[originalName].appliesTo = apps;
      state.categories[originalName].photo = state.temporaryCategoryPhoto || '';
      showToast('Updated', `Merchandise specifications updated for ${originalName}.`, 'success');
    }
  }

  saveToLocalStorage();
  closeCategoryModal();
  renderCategoriesTab();
}

window.deleteCategory = function(name) {
  const CORE_CATEGORIES = [
    'T-shirt', 'Trouser', 'Helmet', 'Knee Guard', 'Elbow Guard', 
    'Chest Guard', 'Hand Gloves', 'Small Thermal Bag', 'Big Thermal Bag', 'Delivery Box'
  ];
  if (CORE_CATEGORIES.includes(name)) {
    showToast('Action Restrained', 'Core standard merchandise categories cannot be deleted.', 'error');
    return;
  }

  if (confirm(`Are you sure you want to permanently delete custom category "${name}" from system?`)) {
    delete state.categories[name];
    saveToLocalStorage();
    renderCategoriesTab();
    showToast('Purged', `Custom category "${name}" removed from assets catalog.`, 'warning');
  }
};

window.resetCategoriesToDefault = function() {
  if (confirm('Warning: This will restore merchandise categories to standard factory definitions. All custom categories and master photos of default cargo items will be completely overwritten. Are you sure?')) {
    state.categories = { ...DEFAULT_CATEGORIES_DATA };
    saveToLocalStorage();
    renderCategoriesTab();
    showToast('Restores Settings', 'Core merchandise catalogs reset to default.', 'success');
  }
};

window.renderCategoriesTab = function() {
  if (!state.categories) {
    state.categories = { ...DEFAULT_CATEGORIES_DATA };
  }
  
  const grid = document.getElementById('categories-interactive-grid');
  if (!grid) return;
  
  grid.innerHTML = '';
  
  const categoriesList = Object.entries(state.categories);
  
  let totalCount = categoriesList.length;
  let photoCount = 0;
  let customCount = 0;
  
  const CORE_CATEGORIES = [
    'T-shirt', 'Trouser', 'Helmet', 'Knee Guard', 'Elbow Guard', 
    'Chest Guard', 'Hand Gloves', 'Small Thermal Bag', 'Big Thermal Bag', 'Delivery Box'
  ];
  
  categoriesList.forEach(([name, cat]) => {
    if (cat.photo) photoCount++;
    if (!CORE_CATEGORIES.includes(name)) customCount++;
    
    const isCore = CORE_CATEGORIES.includes(name);
    
    let photoHtml = '';
    if (cat.photo) {
      photoHtml = `<img src="${cat.photo}" style="width:100%; height:100%; object-fit:cover;" referrerPolicy="no-referrer" />`;
    } else {
      photoHtml = `
        <div style="text-align:center; color:var(--text-muted); padding:10px;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:22px; height:22px; margin:0 auto 3px; opacity:0.6;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
          <span style="font-size:8px; font-weight:600; display:block;">NO PHOTO</span>
        </div>
      `;
    }
    
    let appliesBadges = '';
    const apps = cat.appliesTo || [];
    apps.forEach(app => {
      const cls = app === 'Bike Rider' ? 'badge-keeta' : 'badge-snoonu';
      appliesBadges += `<span class="badge ${cls}" style="font-size:10px; padding:2px 6px; margin-right:4px; margin-bottom:4px; display:inline-block;">${app}</span>`;
    });
    
    const deleteBtnHtml = isCore ? '' : `
      <button class="btn btn-red" style="width:32px; height:32px; margin:0; padding:0; display:flex; align-items:center; justify-content:center;" onclick="deleteCategory('${name}')" title="Delete Custom Category">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px; height:14px;"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
      </button>
    `;
    
    grid.innerHTML += `
      <div class="category-card hover-highlight" style="background: var(--bg-panel); border: 1px solid var(--border-color); border-radius: var(--border-radius-md); box-shadow: var(--card-shadow); padding: 16px; display: flex; flex-direction: column; justify-content: space-between; gap: 14px; position: relative;">
        
        <div style="display: flex; gap: 12px; align-items: flex-start;">
          <div style="width: 70px; height: 70px; background: var(--bg-light); border: 1px solid var(--border-color); border-radius: var(--border-radius-sm); overflow: hidden; display: flex; align-items: center; justify-content: center; flex-shrink: 0; cursor: ${cat.photo ? 'zoom-in' : 'default'}; position: relative;" onclick="${cat.photo ? `window.zoomPhoto(state.categories['${name}'].photo)` : ''}" title="${cat.photo ? 'Click to zoom reference image' : 'Category Reference Image'}">
            ${photoHtml}
          </div>
          
          <div style="display: flex; flex-direction: column; flex-grow: 1; min-width: 0;">
            <h3 style="font-size: 14.5px; font-weight: 700; color: var(--text-dark); margin: 0 0 3px 0; display: flex; align-items: center; gap: 6px;">
              ${name}
              ${isCore ? '' : '<span class="badge badge-blue" style="font-size:8.5px; padding:2px 4px;">Custom</span>'}
            </h3>
            <p style="font-size: 11.5px; color: var(--text-muted); margin: 0 0 6px 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.35; height: 32px;" title="${cat.description || ''}">
              ${cat.description || 'No description provided.'}
            </p>
            <div style="display: flex; flex-wrap: wrap;">
              ${appliesBadges}
            </div>
          </div>
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid var(--border-color); padding-top: 10px; margin-top: 4px;">
          <div style="display: flex; flex-direction: column;">
            <span style="font-size: 10px; color: var(--text-muted);">Replacement Cost</span>
            <span style="font-size: 13.5px; font-weight: 700; color: var(--primary-green);">${cat.cost || 0} QAR</span>
          </div>

          <div style="display: flex; gap: 6px; align-items: center;">
            <button class="btn btn-outline btn-sm" style="padding: 5px 8px; font-size: 11px; height: 32px;" onclick="triggerCategoryPhotoUpload('${name}')">
              📸 ${cat.photo ? 'Change' : 'Upload'}
            </button>
            <input type="file" id="category-file-${name}" accept="image/*" style="display: none;" onchange="handleCategoryPhotoSelect(this, '${name}')" />
            
            <button class="btn btn-outline" style="width: 32px; height: 32px; margin: 0; padding: 0; display: flex; align-items: center; justify-content: center;" onclick="openCategoryEditModal('${name}')" title="Edit details">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
            </button>
            
            ${deleteBtnHtml}
          </div>
        </div>
      </div>
    `;
  });
  
  const totalCountEl = document.getElementById('stats-cat-count');
  const photoCountEl = document.getElementById('stats-cat-photos');
  const customCountEl = document.getElementById('stats-cat-custom');
  if (totalCountEl) totalCountEl.textContent = totalCount;
  if (photoCountEl) photoCountEl.textContent = photoCount;
  if (customCountEl) customCountEl.textContent = customCount;
};
