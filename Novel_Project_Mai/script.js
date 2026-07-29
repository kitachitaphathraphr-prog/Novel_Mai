/* ==========================================================================
   NOVEL PROJECT - WEB READING APPLICATION CORE ENGINE (VANILLA JS)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Application State
    let novelsData = [];
    let currentNovel = null;
    let currentChapter = null;
    let totalPages = 1;
    let currentPageIndex = 0;
    const COLUMN_GAP = 40; // matches style.css

    // User settings (loaded from localStorage or defaults)
    const settings = {
        fontSize: parseInt(localStorage.getItem('novel_font_size')) || 18,
        theme: localStorage.getItem('novel_theme') || 'theme-dark-fantasy',
        mode: localStorage.getItem('novel_mode') || 'mode-scroll'
    };

    // User reading progress database
    let progressDb = JSON.parse(localStorage.getItem('novel_project_progress')) || {};

    // 2. DOM Elements Cache
    const el = {
        appContainer: document.getElementById('app-container'),
        libraryView: document.getElementById('library-view'),
        detailView: document.getElementById('detail-view'),
        readerView: document.getElementById('reader-view'),
        
        novelsList: document.getElementById('novels-list'),
        novelDetails: document.getElementById('novel-details'),
        
        // Navigation links
        navHome: document.getElementById('nav-home'),
        navLibrary: document.getElementById('nav-library'),
        themeShortcut: document.getElementById('theme-shortcut-toggle'),
        
        // Reader elements
        readerBack: document.getElementById('reader-back-to-novel'),
        readerChapterTitle: document.getElementById('reader-chapter-header-title'),
        readerSettingsToggle: document.getElementById('reader-settings-toggle'),
        settingsPanel: document.getElementById('settings-panel'),
        closeSettings: document.getElementById('close-settings'),
        
        // Settings panel controls
        fontDecrease: document.getElementById('font-decrease'),
        fontIncrease: document.getElementById('font-increase'),
        fontSizeDisplay: document.getElementById('font-size-display'),
        themeOpts: document.querySelectorAll('.theme-opt'),
        layoutOpts: document.querySelectorAll('.layout-opt'),
        btnModeScroll: document.getElementById('btn-mode-scroll'),
        btnModePage: document.getElementById('btn-mode-page'),
        
        // Reader container
        readerContentBox: document.getElementById('reader-content-box'),
        chapterTextContainer: document.getElementById('chapter-text-container'),
        readingProgress: document.getElementById('reading-progress'),
        
        // Page mode navigation
        pageNavOverlay: document.getElementById('page-nav-overlay'),
        pagePrevBtn: document.getElementById('page-prev-btn'),
        pageNextBtn: document.getElementById('page-next-btn'),
        pageCounterBadge: document.getElementById('page-counter-badge'),
        
        // Chapter bottom navigation
        prevChapterBtn: document.getElementById('prev-chapter-btn'),
        nextChapterBtn: document.getElementById('next-chapter-btn'),
        readingPctText: document.getElementById('reading-pct-text')
    };

    // 3. Router Engine
    const router = async () => {
        const hash = window.location.hash || '#home';
        
        // Close settings panel on route change
        el.settingsPanel.classList.remove('active');

        // Parse Routes
        if (hash === '#home' || hash === '#library') {
            switchView(el.libraryView);
            updateNavActive(hash);
            await ensureNovelsLoaded();
            renderLibrary();
        } 
        else if (hash.startsWith('#novel/')) {
            const novelId = hash.split('/')[1];
            switchView(el.detailView);
            updateNavActive('#library');
            await ensureNovelsLoaded();
            const novel = novelsData.find(n => n.id === novelId);
            if (novel) {
                currentNovel = novel;
                renderNovelDetails(novel);
            } else {
                showError(el.detailView, 'ไม่พบนิยายที่คุณกำลังค้นหา');
            }
        } 
        else if (hash.startsWith('#read/')) {
            const parts = hash.split('/');
            const novelId = parts[1];
            const chapterId = parts[2];
            
            switchView(el.readerView);
            await ensureNovelsLoaded();
            
            const novel = novelsData.find(n => n.id === novelId);
            if (novel) {
                currentNovel = novel;
                const chapter = novel.chapters.find(c => c.id === chapterId);
                if (chapter) {
                    currentChapter = chapter;
                    await loadChapter(novel, chapter);
                } else {
                    showError(el.readerView, 'ไม่พบตอนที่คุณกำลังค้นหา');
                }
            } else {
                showError(el.readerView, 'ไม่พบนิยายเล่มนี้');
            }
        } 
        else {
            // Fallback
            window.location.hash = '#home';
        }
    };

    const switchView = (targetView) => {
        // Scroll to top of window
        window.scrollTo(0, 0);
        
        // Hide all views with transitions
        document.querySelectorAll('.app-view').forEach(view => {
            view.classList.remove('active-view');
        });
        
        // Show target view
        targetView.classList.add('active-view');
    };

    const updateNavActive = (hash) => {
        el.navHome.classList.remove('active');
        el.navLibrary.classList.remove('active');
        
        if (hash === '#home') {
            el.navHome.classList.add('active');
        } else {
            el.navLibrary.classList.add('active');
        }
    };

    // 4. Data Layer
    const ensureNovelsLoaded = async () => {
        if (novelsData.length > 0) return;
        try {
            // Load from preloaded local database variables (CORS bypass for file://)
            if (typeof NOVELS_DATA !== 'undefined') {
                novelsData = NOVELS_DATA;
            } else {
                // Fallback to fetch if data.js wasn't loaded
                const response = await fetch('Content/novels.json');
                if (!response.ok) throw new Error('Network response was not ok');
                novelsData = await response.json();
            }
        } catch (error) {
            console.error('Error fetching novels data:', error);
            showError(el.libraryView, 'ไม่สามารถโหลดข้อมูลนิยายได้ กรุณาลองใหม่อีกครั้ง');
        }
    };

    // 5. View Renderers
    const renderLibrary = () => {
        el.novelsList.innerHTML = '';
        
        novelsData.forEach(novel => {
            // Check if there is saved progress
            const novelProg = progressDb[novel.id];
            const hasProgress = !!novelProg;
            let progressLabel = '<i class="fa-solid fa-book-open"></i> เริ่มอ่าน';
            
            if (hasProgress) {
                const readChapterObj = novel.chapters.find(c => c.id === novelProg.lastReadChapter);
                const chapTitle = readChapterObj ? readChapterObj.title.split(':')[0] : 'บางตอน';
                const pct = Math.round(novelProg.scrollPct * 100);
                progressLabel = `<i class="fa-solid fa-circle-play"></i> อ่านต่อ (${chapTitle} - ${pct}%)`;
            }

            const card = document.createElement('div');
            card.className = 'novel-card';
            card.innerHTML = `
                <div class="card-img-wrapper">
                    <img src="${novel.cover}" alt="${novel.title}" class="card-img" onerror="this.src='https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=500'">
                    <div class="card-overlay"></div>
                </div>
                <div class="card-content">
                    <div>
                        <h3 class="card-title">${novel.title}</h3>
                        <div class="card-author">${novel.author}</div>
                        <p class="card-desc">${novel.description}</p>
                    </div>
                    <button class="btn-card-read">${progressLabel}</button>
                </div>
            `;
            
            card.addEventListener('click', () => {
                window.location.hash = `#novel/${novel.id}`;
            });
            
            el.novelsList.appendChild(card);
        });
    };

    const renderNovelDetails = (novel) => {
        // Saved progress calculation for Detail View
        const novelProg = progressDb[novel.id];
        let primaryBtnText = '<i class="fa-solid fa-play"></i> เริ่มอ่านตอนแรก';
        let primaryBtnHash = `#read/${novel.id}/${novel.chapters[0].id}`;
        let resumeInfoHtml = '';

        if (novelProg && novelProg.lastReadChapter) {
            const chapObj = novel.chapters.find(c => c.id === novelProg.lastReadChapter);
            if (chapObj) {
                primaryBtnText = `<i class="fa-solid fa-circle-play"></i> อ่านต่อจากตอนล่าสุด`;
                primaryBtnHash = `#read/${novel.id}/${novelProg.lastReadChapter}`;
                resumeInfoHtml = `<div class="resume-chap-badge">อ่านค้างไว้ที่: ${chapObj.title} (${Math.round(novelProg.scrollPct * 100)}%)</div>`;
            }
        }

        el.novelDetails.innerHTML = `
            <div class="detail-header-panel">
                <div class="detail-cover-wrapper">
                    <img src="${novel.cover}" alt="${novel.title}" class="detail-cover" onerror="this.src='https://images.unsplash.com/photo-1543002588-bfa74002ed7e?auto=format&fit=crop&q=80&w=500'">
                </div>
                <div class="detail-info">
                    <div>
                        <h1 class="detail-title">${novel.title}</h1>
                        <div class="detail-author">ผู้แต่ง: ${novel.author}</div>
                        <p class="detail-desc">${novel.description}</p>
                        ${resumeInfoHtml}
                    </div>
                    <div class="detail-actions">
                        <a href="${primaryBtnHash}" class="btn-detail-primary">${primaryBtnText}</a>
                    </div>
                </div>
            </div>

            <div class="detail-chapters-panel">
                <h2 class="chapters-title"><i class="fa-solid fa-list-ul"></i> สารบัญ (${novel.chapters.length} ตอน)</h2>
                <div class="chapters-list">
                    ${novel.chapters.map((chap, idx) => {
                        const isRead = novelProg && novelProg.lastReadChapter === chap.id;
                        const activeClass = isRead ? 'style="border-color: var(--accent); background: rgba(167,29,29,0.03);"' : '';
                        const checkmarkHtml = isRead ? '<span style="color: var(--accent); font-size: 0.8rem; margin-right: 8px;"><i class="fa-solid fa-bookmark"></i> อ่านล่าสุด</span>' : '';
                        
                        return `
                            <div class="chapter-item" ${activeClass}>
                                <div class="chap-info">
                                    <span class="chap-title">${chap.title}</span>
                                    <span class="chap-meta">ตอนที่ ${idx + 1}</span>
                                </div>
                                <div>
                                    ${checkmarkHtml}
                                    <a href="#read/${novel.id}/${chap.id}" class="btn-read-chap">อ่านตอนนี้</a>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    };

    // 6. Reader Engine
    const loadChapter = async (novel, chapter) => {
        el.chapterTextContainer.innerHTML = `
            <div class="loading-spinner">
                <i class="fa-solid fa-circle-notch fa-spin"></i> กำลังดาวน์โหลดเนื้อหา...
            </div>
        `;
        
        // Update header back button link
        el.readerBack.href = `#novel/${novel.id}`;
        
        // Disable nav buttons temporarily
        el.prevChapterBtn.disabled = true;
        el.nextChapterBtn.disabled = true;

        try {
            let rawText = '';
            
            // Use in-memory content if available to bypass CORS
            if (chapter.content) {
                rawText = chapter.content;
            } else {
                // Fallback to fetch
                const response = await fetch(chapter.file);
                if (!response.ok) throw new Error('Failed to fetch chapter text');
                rawText = await response.text();
            }
            
            // Format text paragraphs
            // Filter empty lines and assemble HTML paragraphs
            const lines = rawText.split('\n')
                .map(l => l.trim())
                .filter(l => l.length > 0);
            
            // Render content
            el.chapterTextContainer.innerHTML = `
                <div class="chapter-title-block">
                    <div class="novel-parent-title">${novel.title}</div>
                    <h1>${chapter.title}</h1>
                </div>
                <div class="chapter-paragraphs-body">
                    ${lines.map(line => `<p>${line}</p>`).join('')}
                </div>
            `;

            // Display Title
            el.readerChapterTitle.textContent = chapter.title;

            // Apply User Preferences (Font Size, Theme, Layout Mode)
            applySettings();

            // Set Navigation Buttons state
            const currentIdx = novel.chapters.findIndex(c => c.id === chapter.id);
            
            if (currentIdx > 0) {
                el.prevChapterBtn.disabled = false;
                el.prevChapterBtn.onclick = () => {
                    window.location.hash = `#read/${novel.id}/${novel.chapters[currentIdx - 1].id}`;
                };
            } else {
                el.prevChapterBtn.disabled = true;
            }

            if (currentIdx < novel.chapters.length - 1) {
                el.nextChapterBtn.disabled = false;
                el.nextChapterBtn.onclick = () => {
                    window.location.hash = `#read/${novel.id}/${novel.chapters[currentIdx + 1].id}`;
                };
            } else {
                el.nextChapterBtn.disabled = true;
            }

            // Reset page indexing or scroll position
            currentPageIndex = 0;
            totalPages = 1;

            // Wait for DOM layout rendering to complete
            setTimeout(() => {
                restoreReadingPosition(novel.id, chapter.id);
            }, 100);

        } catch (error) {
            console.error('Error fetching chapter:', error);
            showError(el.chapterTextContainer, 'ขออภัย ไม่สามารถโหลดเนื้อหาบทเรียนได้ในขณะนี้');
        }
    };

    // Apply reader configurations
    const applySettings = () => {
        // 1. Font Size
        el.chapterTextContainer.style.fontSize = `${settings.fontSize}px`;
        el.fontSizeDisplay.textContent = `${settings.fontSize}px`;

        // 2. Themes (remove existing body classes, set new one)
        document.body.className = '';
        document.body.classList.add(settings.theme);
        
        // Update header shortcut icon based on active theme
        if (settings.theme === 'theme-light') {
            el.themeShortcut.innerHTML = '<i class="fa-solid fa-sun"></i>';
        } else if (settings.theme === 'theme-sepia') {
            el.themeShortcut.innerHTML = '<i class="fa-solid fa-compass"></i>';
        } else {
            el.themeShortcut.innerHTML = '<i class="fa-solid fa-moon"></i>';
        }

        el.themeOpts.forEach(btn => {
            if (btn.getAttribute('data-theme') === settings.theme) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // 3. Layout mode
        el.readerContentBox.className = 'reader-content-box';
        el.readerContentBox.classList.add(settings.mode);
        
        el.layoutOpts.forEach(btn => {
            if (btn.getAttribute('data-mode') === settings.mode) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // Reset scroll transformations on layout changes
        const textBody = el.chapterTextContainer.querySelector('.chapter-paragraphs-body');
        if (textBody) {
            textBody.style.transform = 'none';
        }

        // Recalculate layout metrics
        if (settings.mode === 'mode-page') {
            setTimeout(rebuildPageMetrics, 50);
        } else {
            updateScrollProgress();
        }
    };

    // Calculate columns and total pages in Page Mode
    const rebuildPageMetrics = () => {
        if (settings.mode !== 'mode-page' || !currentChapter) return;

        const textBody = el.chapterTextContainer.querySelector('.chapter-paragraphs-body');
        if (!textBody) return;

        // Container measurements
        const boxWidth = el.readerContentBox.clientWidth;
        
        // Calculate scrollWidth
        const scrollWidth = textBody.scrollWidth;
        
        // Mathematical Page calculations
        totalPages = Math.round((scrollWidth + COLUMN_GAP) / (boxWidth + COLUMN_GAP));
        if (totalPages < 1) totalPages = 1;

        // Bound check currentPageIndex
        if (currentPageIndex >= totalPages) {
            currentPageIndex = totalPages - 1;
        }
        if (currentPageIndex < 0) currentPageIndex = 0;

        // Shift slider translate properties
        const offset = currentPageIndex * (boxWidth + COLUMN_GAP);
        textBody.style.transform = `translateX(-${offset}px)`;

        // Update indicators
        el.pageCounterBadge.textContent = `หน้า ${currentPageIndex + 1} / ${totalPages}`;
        
        // Update progress bar width
        const pct = totalPages > 1 ? currentPageIndex / (totalPages - 1) : 0;
        el.readingProgress.style.width = `${pct * 100}%`;
        el.readingPctText.textContent = `ความคืบหน้า ${Math.round(pct * 100)}%`;

        // Save progress details
        saveReadingProgress(currentNovel.id, currentChapter.id, pct, currentPageIndex);
    };

    // Page navigation methods
    const turnPage = (direction) => {
        if (settings.mode !== 'mode-page') return;

        if (direction === 'next') {
            if (currentPageIndex < totalPages - 1) {
                currentPageIndex++;
                rebuildPageMetrics();
            } else {
                // If on last page, try to trigger next chapter
                if (!el.nextChapterBtn.disabled) {
                    el.nextChapterBtn.click();
                }
            }
        } else if (direction === 'prev') {
            if (currentPageIndex > 0) {
                currentPageIndex--;
                rebuildPageMetrics();
            } else {
                // If on page 0, try to trigger previous chapter
                if (!el.prevChapterBtn.disabled) {
                    el.prevChapterBtn.click();
                }
            }
        }
    };

    // Scroll metrics calculations
    const updateScrollProgress = () => {
        if (settings.mode !== 'mode-scroll' || !currentChapter) return;

        const totalScrollable = document.documentElement.scrollHeight - window.innerHeight;
        let pct = 0;

        if (totalScrollable > 0) {
            pct = window.scrollY / totalScrollable;
        }

        if (pct < 0) pct = 0;
        if (pct > 1) pct = 1;

        // Update progress bar
        el.readingProgress.style.width = `${pct * 100}%`;
        el.readingPctText.textContent = `ความคืบหน้า ${Math.round(pct * 100)}%`;

        // Save state (throttled/on-the-fly)
        saveReadingProgress(currentNovel.id, currentChapter.id, pct, 0);
    };

    // Save state helper
    const saveReadingProgress = (novelId, chapterId, scrollPct, pageIdx) => {
        progressDb[novelId] = {
            lastReadChapter: chapterId,
            scrollPct: scrollPct,
            pageIndex: pageIdx,
            timestamp: Date.now()
        };
        localStorage.setItem('novel_project_progress', JSON.stringify(progressDb));
    };

    // Restore state helper
    const restoreReadingPosition = (novelId, chapterId) => {
        const saved = progressDb[novelId];
        
        if (saved && saved.lastReadChapter === chapterId) {
            if (settings.mode === 'mode-scroll') {
                const totalScrollable = document.documentElement.scrollHeight - window.innerHeight;
                if (totalScrollable > 0) {
                    window.scrollTo(0, saved.scrollPct * totalScrollable);
                }
            } else {
                currentPageIndex = saved.pageIndex || 0;
                rebuildPageMetrics();
            }
        } else {
            // New position (0)
            if (settings.mode === 'mode-scroll') {
                window.scrollTo(0, 0);
                updateScrollProgress();
            } else {
                currentPageIndex = 0;
                rebuildPageMetrics();
            }
        }
    };

    // 7. Error Renderer
    const showError = (container, message) => {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; border: 1px solid var(--accent); border-radius: 12px; max-width: 500px; margin: 40px auto; background: rgba(167,29,29,0.05);">
                <i class="fa-solid fa-triangle-exclamation" style="font-size: 3rem; color: var(--accent); margin-bottom: 16px;"></i>
                <h2>เกิดข้อผิดพลาด</h2>
                <p style="color: var(--text-secondary); margin: 12px 0 20px 0;">${message}</p>
                <a href="#home" class="btn-primary" style="display: inline-block;">กลับสู่หน้าแรก</a>
            </div>
        `;
    };

    // 8. Event Listeners Setup
    
    // Window Hash Navigation (Routing)
    window.addEventListener('hashchange', router);
    
    // Page load routing
    router();

    // Settings Toggle Button
    el.readerSettingsToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        el.settingsPanel.classList.toggle('active');
    });

    el.closeSettings.addEventListener('click', () => {
        el.settingsPanel.classList.remove('active');
    });

    // Close floating settings clicking outside
    document.addEventListener('click', (e) => {
        if (!el.settingsPanel.contains(e.target) && e.target !== el.readerSettingsToggle && !el.readerSettingsToggle.contains(e.target)) {
            el.settingsPanel.classList.remove('active');
        }
    });

    // Font Size modification triggers
    el.fontDecrease.addEventListener('click', () => {
        if (settings.fontSize > 14) {
            settings.fontSize -= 2;
            localStorage.setItem('novel_font_size', settings.fontSize);
            applySettings();
        }
    });

    el.fontIncrease.addEventListener('click', () => {
        if (settings.fontSize < 30) {
            settings.fontSize += 2;
            localStorage.setItem('novel_font_size', settings.fontSize);
            applySettings();
        }
    });

    // Background themes selectors
    el.themeOpts.forEach(opt => {
        opt.addEventListener('click', () => {
            const selectedTheme = opt.getAttribute('data-theme');
            settings.theme = selectedTheme;
            localStorage.setItem('novel_theme', selectedTheme);
            applySettings();
        });
    });

    // Quick cycle theme shortcut in navigation bar
    el.themeShortcut.addEventListener('click', () => {
        const themeList = ['theme-dark-fantasy', 'theme-sepia', 'theme-light'];
        let currentIdx = themeList.indexOf(settings.theme);
        currentIdx = (currentIdx + 1) % themeList.length;
        
        settings.theme = themeList[currentIdx];
        localStorage.setItem('novel_theme', settings.theme);
        applySettings();
    });

    // Reading mode layout selectors
    el.layoutOpts.forEach(opt => {
        opt.addEventListener('click', () => {
            const selectedMode = opt.getAttribute('data-mode');
            settings.mode = selectedMode;
            localStorage.setItem('novel_mode', selectedMode);
            applySettings();
        });
    });

    // Page arrows clicks
    el.pagePrevBtn.addEventListener('click', () => turnPage('prev'));
    el.pageNextBtn.addEventListener('click', () => turnPage('next'));

    // Keyboard Hotkeys Navigation (Reader accessibility)
    document.addEventListener('keydown', (e) => {
        if (window.location.hash.startsWith('#read/')) {
            if (settings.mode === 'mode-page') {
                if (e.key === 'ArrowLeft') turnPage('prev');
                if (e.key === 'ArrowRight') turnPage('next');
            } else {
                if (e.key === 'ArrowLeft' && !el.prevChapterBtn.disabled) el.prevChapterBtn.click();
                if (e.key === 'ArrowRight' && !el.nextChapterBtn.disabled) el.nextChapterBtn.click();
            }
        }
    });

    // Window scrolling monitoring
    window.addEventListener('scroll', () => {
        if (window.location.hash.startsWith('#read/') && settings.mode === 'mode-scroll') {
            updateScrollProgress();
        }
    });

    // Debounced Resize event listener
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (window.location.hash.startsWith('#read/') && settings.mode === 'mode-page') {
                rebuildPageMetrics();
            }
        }, 150);
    });
});
