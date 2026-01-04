// ==UserScript==
// @name         youmind资源添加插件
// @namespace    http://tampermonkey.net/
// @version      2026-01-03
// @description  try to take over the world!
// @author       You
// @match        https://youmind.com/boards/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youmind.com
// @grant        none
// ==/UserScript==


// youmind资源拖拽和点击添加插件
(function () {
    console.log('启动youmind资源增强插件...');

    // 1. 核心功能：添加资源到聊天
    // 定义在最前面，确保任何地方都能调用
    function addResourceToChat(resourceData) {
        const { resourceId, imageSrc, title } = resourceData;

        // 查找 ProseMirror 编辑器
        const askAiTextarea = document.querySelector('[data-ask-ai-textarea="true"]');
        if (!askAiTextarea) {
            console.error('Plugin Error: 未找到输入框 [data-ask-ai-textarea]');
            return;
        }

        const editor = askAiTextarea.querySelector('.ProseMirror');
        if (!editor) {
            console.error('Plugin Error: 未找到 ProseMirror 编辑器');
            return;
        }

        // 检查是否已存在相同的 mention
        const existingMention = editor.querySelector(`[data-id="${resourceId}"]`);
        if (existingMention) {
            console.log(`资源 ${resourceId} 已存在，跳过`);
            // 高亮提示
            existingMention.style.transition = 'background-color 0.3s ease';
            existingMention.style.backgroundColor = 'rgba(59, 130, 246, 0.3)';
            setTimeout(() => existingMention.style.backgroundColor = '', 300);
            return;
        }

        console.log('Adding resource:', title, resourceId);

        // 聚焦编辑器
        editor.focus();

        // 构建 mention HTML
        const mentionHtml = `<span data-type="mention-file" data-id="${resourceId}" data-mention-type="snip" class="mention-file" contenteditable="false">@${title || 'resource'}</span> `;
        const mentionText = `@${title || 'resource'} `;

        try {
            // 尝试使用 ClipboardEvent 模拟粘贴 (首选，最兼容 Tiptap)
            const pasteEvent = new ClipboardEvent('paste', {
                bubbles: true,
                cancelable: true,
                clipboardData: new DataTransfer()
            });
            pasteEvent.clipboardData.setData('text/html', mentionHtml);
            pasteEvent.clipboardData.setData('text/plain', mentionText);
            editor.dispatchEvent(pasteEvent);
        } catch (e) {
            console.warn('Paste event failed, using execCommand fallback', e);
            try {
                // 降级方案
                document.execCommand('insertHTML', false, mentionHtml);
            } catch (err) {
                console.error('Insert failed:', err);
            }
        }
    }

    // 2. 处理单个列表项（List View）
    function processListItem(listItem) {
        if (listItem.dataset.hasChatButton) return;

        const groupContainer = listItem.querySelector('.group');
        if (!groupContainer) return;

        const menuButton = groupContainer.querySelector('button[data-slot="dropdown-menu-trigger"]');
        if (!menuButton) return;

        const entityId = listItem.dataset.entityId;
        const mainButton = groupContainer.querySelector('button[title]');
        const title = mainButton ? mainButton.getAttribute('title') : 'Resource';
        const img = groupContainer.querySelector('img');
        const imageSrc = img ? img.src : null;

        if (!entityId) return;

        const addToChatBtn = document.createElement('button');
        addToChatBtn.className = 'items-center justify-center whitespace-nowrap font-normal transition-all [&_svg]:pointer-events-none shrink-0 [&_svg]:shrink-0 outline-none aria-invalid:border-destructive disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed rounded-md gap-0 text-accent-foreground hover:bg-snip-card active:bg-muted hover:text-accent-foreground disabled:text-muted-foreground h-6 w-6 p-[4px] [&_svg]:size-[16px] hidden group-hover:flex mr-1';
        addToChatBtn.type = 'button';
        addToChatBtn.title = '添加到聊天';
        addToChatBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-message-square-plus">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                <path d="M9 10h6"/>
                <path d="M12 7v6"/>
            </svg>
        `;

        addToChatBtn.addEventListener('click', (e) => {
            e.preventDefault(); e.stopPropagation();
            addResourceToChat({ resourceId: entityId, imageSrc: imageSrc, title: title });
            addToChatBtn.style.transform = 'scale(0.9)';
            setTimeout(() => addToChatBtn.style.transform = 'scale(1)', 150);
        });

        menuButton.parentNode.insertBefore(addToChatBtn, menuButton);
        listItem.dataset.hasChatButton = 'true';
    }

    // 3. 处理单个网格卡片（Masonry Grid）
    function processCard(card) {
        if (card.dataset.hasChatButton) return;
        if (!card.querySelector('img') && !card.textContent.trim()) return;

        let actionsContainer = card.querySelector('.flex.flex-row.items-center.transition-opacity.absolute.right-4.top-3');
        if (!actionsContainer) {
            actionsContainer = document.createElement('div');
            actionsContainer.className = 'flex flex-row items-center transition-opacity absolute right-4 top-3 opacity-0 group-hover:opacity-100';
            card.appendChild(actionsContainer);
        }

        const addToChatBtn = document.createElement('button');
        addToChatBtn.className = 'inline-flex items-center justify-center whitespace-nowrap font-normal transition-all [&_svg]:pointer-events-none shrink-0 [&_svg]:shrink-0 outline-none aria-invalid:border-destructive disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed text-accent-foreground active:bg-muted hover:text-accent-foreground disabled:text-muted-foreground text-sm [&_svg]:size-[16px] gap-0 p-1.5 py-1.5 px-4 has-[>svg]:px-3 leading-5 h-8 w-8 rounded-full bg-[#E4E4E7] hover:bg-[#E4E4E7]/90 !text-black mr-2';
        addToChatBtn.type = 'button';
        addToChatBtn.setAttribute('data-slot', 'button');
        addToChatBtn.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-message-square-plus">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                <path d="M9 10h6"/>
                <path d="M12 7v6"/>
            </svg>
        `;

        addToChatBtn.addEventListener('click', (e) => {
            e.preventDefault(); e.stopPropagation();

            const imgElement = card.querySelector('img');
            const titleElement = card.querySelector('.line-clamp-1') || card.querySelector('.truncate');

            let resourceId = card.dataset.entityId;
            if (!resourceId) { const ec = card.closest('[data-entity-id]'); if (ec) resourceId = ec.dataset.entityId; }
            if (!resourceId && card.dataset.resourceId) resourceId = card.dataset.resourceId;
            if (!resourceId) resourceId = `temp-${Date.now()}`;

            addResourceToChat({
                resourceId: resourceId,
                imageSrc: imgElement ? imgElement.src : '',
                title: titleElement ? titleElement.textContent.trim() : 'Resource'
            });

            addToChatBtn.style.transform = 'scale(0.9)';
            setTimeout(() => addToChatBtn.style.transform = 'scale(1)', 150);
        });

        actionsContainer.insertBefore(addToChatBtn, actionsContainer.firstChild);
        card.dataset.hasChatButton = 'true';
    }

    // 4. 初始化 DropZone 样式和事件
    function initializeDropZone(dropZone) {
        if (dropZone.dataset.dropZoneInitialized) return;
        dropZone.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; dropZone.classList.add('drag-over'); });
        dropZone.addEventListener('dragleave', () => { dropZone.classList.remove('drag-over'); });
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault(); dropZone.classList.remove('drag-over');
            try { addResourceToChat(JSON.parse(e.dataTransfer.getData('application/youmind-resource'))); } catch (err) {
                console.error('Json Error', err);
            }
        });

        if (!document.getElementById('youmind-plugin-styles')) {
            const style = document.createElement('style');
            style.id = 'youmind-plugin-styles';
            style.textContent = `
                [data-ask-ai-textarea="true"].drag-over { border: 2px solid #3b82f6 !important; background-color: rgba(59, 130, 246, 0.08) !important; } 
                .add-to-chat-btn { transform: scale(1); transition: transform 0.2s; } 
                .add-to-chat-btn:active { transform: scale(0.9); }
            `;
            document.head.appendChild(style);
        }
        dropZone.dataset.dropZoneInitialized = 'true';
    }

    // 5. 统一处理 & 分组筛选 (Two Dimensions: Type + Group)
    let activeTypeFilter = 'All';  // Type dimension (Article, Video, etc.)
    let activeGroupFilter = 'All'; // Group dimension (Attachments, Thoughts, Snips)
    let searchValue = '';
    const typeCounts = new Map();  // Type counts
    const groupCounts = new Map(); // Group counts (original)

    // Helper: Detect Type (Media Type)
    // The app stores type info somewhere - we search thoroughly
    function detectType(card) {
        // === 1. Search all data-* attributes on card and ancestors ===
        let el = card;
        while (el && el !== document.body) {
            const attrs = el.dataset;
            for (const key in attrs) {
                const val = (attrs[key] || '').toLowerCase();
                // Common attribute names: type, resourceType, snipType, entityType, contentType, mediaType
                if (/type|kind|category/i.test(key)) {
                    if (val.includes('article') || val.includes('link') || val.includes('bookmark')) return 'Article';
                    if (val.includes('video')) return 'Video';
                    if (val.includes('voice') || val.includes('audio') || val.includes('podcast')) return 'Audio';
                    if (val.includes('image') || val.includes('photo') || val.includes('picture')) return 'Image';
                    if (val.includes('pdf')) return 'PDF';
                    if (val.includes('office') || val.includes('doc') || val.includes('excel') || val.includes('word')) return 'Office';
                    if (val.includes('text') || val.includes('txt') || val.includes('file')) return 'Text';
                    if (val.includes('thought') || val.includes('note') || val.includes('memo')) return 'Note';
                }
            }
            el = el.parentElement;
        }

        // === 2. Check ALL class names in card and its descendants ===
        const allClasses = card.className + ' ' + Array.from(card.querySelectorAll('*')).map(e => e.className).join(' ');
        const classLower = allClasses.toLowerCase();

        // Thought/Note detection
        if (classLower.includes('thought') || classLower.includes('memo') || classLower.includes('note-card')) return 'Note';

        // Video detection
        if (classLower.includes('video') || classLower.includes('player')) return 'Video';

        // Audio/Voice detection
        if (classLower.includes('audio') || classLower.includes('voice') || classLower.includes('podcast') || classLower.includes('sound')) return 'Audio';

        // Image detection (specific image container classes)
        if (classLower.includes('image-card') || classLower.includes('photo-card') || classLower.includes('gallery')) return 'Image';

        // === 3. Check for type-specific DOM elements ===
        // Video
        if (card.querySelector('video, [data-video], .video-player, .video-thumbnail')) return 'Video';

        // Audio
        if (card.querySelector('audio, [data-audio], .audio-player, .voice-memo, .audio-thumbnail')) return 'Audio';

        // PDF icon or link
        if (card.querySelector('[class*="pdf"], [data-pdf], a[href$=".pdf"]')) return 'PDF';

        // Office documents
        if (card.querySelector('[class*="office"], [class*="word"], [class*="excel"], a[href$=".docx"], a[href$=".doc"], a[href$=".xlsx"], a[href$=".pptx"]')) return 'Office';

        // === 4. Content-based heuristics (fallback) ===
        const text = card.textContent.trim();
        const links = Array.from(card.querySelectorAll('a[href]'));
        const imgs = Array.from(card.querySelectorAll('img'));

        // Check link hrefs for file extensions
        for (const link of links) {
            const href = (link.href || '').toLowerCase();
            if (href.includes('.pdf')) return 'PDF';
            if (/\.(doc|docx|xls|xlsx|ppt|pptx)/.test(href)) return 'Office';
            if (/\.(mp4|mov|webm|avi|mkv)/.test(href)) return 'Video';
            if (/\.(mp3|wav|aac|m4a|ogg|flac)/.test(href)) return 'Audio';
        }

        // Note: Thought container class (original detection)
        if (card.querySelector('.thought-thumbnail-thought-container')) return 'Note';

        // Image-focused cards: Has significant image, minimal text
        if (imgs.length > 0) {
            const textLength = text.replace(/\s+/g, '').length;
            // If image is prominent (text < 100 chars), classify as Image
            if (textLength < 100) return 'Image';
        }

        // Article: Has external link with substantial text
        if (links.some(a => a.href && !a.href.includes(window.location.hostname)) && text.length > 30) {
            return 'Article';
        }

        // Article fallback: Has any link with substantial text
        if (links.length > 0 && text.length > 50) return 'Article';

        // Text: Pure text, no media
        if (text.length > 0 && imgs.length === 0 && links.length === 0) return 'Text';

        // Catch-all
        if (imgs.length > 0) return 'Image';

        return 'Other';
    }

    // Helper: Detect Group (Original grouping logic)
    function detectGroup(card) {
        if (card.querySelector('.thought-thumbnail-thought-container')) return 'Thoughts';
        if (card.querySelector('img')) return 'Attachments';
        if (card.textContent.trim().length > 0) return 'Snips';
        return 'Others';
    }

    const typeLabels = {
        'All': '全部类型', 'Article': '文章', 'Video': '视频', 'Audio': '语音',
        'Image': '图片', 'PDF': 'PDF', 'Office': 'Office', 'Text': '文本',
        'Note': '笔记', 'Other': '其他'
    };
    const groupLabels = {
        'All': '全部分组', 'Attachments': '附件', 'Thoughts': '想法', 'Snips': '片段', 'Others': '其他'
    };

    function renderFilterBar() {
        const gridItem = document.querySelector('.masonry-grid-item');
        if (!gridItem) return;

        const gridContainer = gridItem.parentElement;
        if (!gridContainer) return;
        const mainContainer = gridContainer.parentElement;
        if (!mainContainer) return;

        let filterContainer = document.getElementById('youmind-plugin-filter-bar');
        if (filterContainer && !document.body.contains(filterContainer)) filterContainer = null;

        if (!filterContainer) {
            filterContainer = document.createElement('div');
            filterContainer.id = 'youmind-plugin-filter-bar';
            // TRANSPARENT: No background, no border - blend with page
            filterContainer.className = 'sticky top-0 z-50 mb-2 w-full';

            filterContainer.innerHTML = `
                <div class="flex items-center gap-6 px-4 h-10 w-full max-w-[1800px] mx-auto">
                    <!-- Group Filter Section -->
                    <div class="flex items-center gap-1 flex-shrink-0" id="youmind-plugin-group-filters"></div>
                    
                    <!-- Separator -->
                    <div class="h-5 w-px bg-border/40"></div>
                    
                    <!-- Type Filter Section -->
                    <div class="flex items-center gap-1 flex-1 overflow-x-auto no-scrollbar" id="youmind-plugin-type-filters"></div>

                    <!-- Search -->
                    <div class="flex items-center gap-2 flex-shrink-0">
                        <div class="relative">
                            <div class="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none text-muted-foreground/40">
                                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                            </div>
                            <input type="text" id="youmind-plugin-search-input" placeholder="搜索..." 
                                class="h-6 w-24 focus:w-40 pl-6 pr-2 bg-transparent text-xs border-none outline-none transition-all placeholder:text-muted-foreground/30 text-muted-foreground focus:text-foreground"
                                value="${searchValue}">
                        </div>
                    </div>
                </div>
            `;
            mainContainer.insertBefore(filterContainer, gridContainer);

            filterContainer.querySelector('#youmind-plugin-search-input').addEventListener('input', (e) => {
                searchValue = e.target.value.toLowerCase();
                applyFilter();
            });
        }

        // Render Group Buttons (Original dimension)
        const groupsContainer = filterContainer.querySelector('#youmind-plugin-group-filters');
        groupsContainer.innerHTML = '';
        const createGroupBtn = (key, label) => {
            const btn = document.createElement('button');
            const isActive = activeGroupFilter === key;
            const count = key === 'All' ? '' : ` (${groupCounts.get(key) || 0})`;
            btn.className = `whitespace-nowrap px-2 py-1 text-xs transition-all rounded select-none ${isActive ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:text-foreground'
                }`;
            btn.textContent = label + count;
            btn.onclick = () => { activeGroupFilter = key; renderFilterBar(); applyFilter(); };
            return btn;
        };
        groupsContainer.appendChild(createGroupBtn('All', groupLabels['All']));
        // Dynamic: show all groups that have items, sorted by preferred order then alphabetically
        const preferredGroupOrder = ['Attachments', 'Thoughts', 'Snips', 'Others'];
        const allGroups = Array.from(groupCounts.keys()).sort((a, b) => {
            const aIdx = preferredGroupOrder.indexOf(a);
            const bIdx = preferredGroupOrder.indexOf(b);
            if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
            if (aIdx !== -1) return -1;
            if (bIdx !== -1) return 1;
            return a.localeCompare(b);
        });
        allGroups.forEach(key => {
            if (groupCounts.get(key) > 0) {
                const label = groupLabels[key] || key; // Use key itself if no label defined
                groupsContainer.appendChild(createGroupBtn(key, label));
            }
        });

        // Render Type Buttons
        const typesContainer = filterContainer.querySelector('#youmind-plugin-type-filters');
        typesContainer.innerHTML = '';
        const createTypeBtn = (key, label) => {
            const btn = document.createElement('button');
            const isActive = activeTypeFilter === key;
            const count = key === 'All' ? '' : ` (${typeCounts.get(key) || 0})`;
            btn.className = `whitespace-nowrap px-2 py-1 text-xs transition-all rounded select-none ${isActive ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground hover:text-foreground'
                }`;
            btn.textContent = label + count;
            btn.onclick = () => { activeTypeFilter = key; renderFilterBar(); applyFilter(); };
            return btn;
        };
        typesContainer.appendChild(createTypeBtn('All', typeLabels['All']));
        ['Article', 'Video', 'Audio', 'Image', 'PDF', 'Office', 'Text', 'Note', 'Other'].forEach(key => {
            if (typeCounts.get(key) > 0) typesContainer.appendChild(createTypeBtn(key, typeLabels[key]));
        });
    }

    function reflowMasonry(visibleCards) {
        if (!visibleCards || visibleCards.length === 0) return;
        const firstCard = visibleCards[0];
        const cardWidth = firstCard.getBoundingClientRect().width;
        const gap = 16;
        const gridItem = document.querySelector('.masonry-grid-item');
        const parent = gridItem ? gridItem.parentElement : null;
        if (!parent) return;
        const parentWidth = parent.getBoundingClientRect().width;
        if (parentWidth < cardWidth) return;
        const colCount = Math.floor((parentWidth + gap) / (cardWidth + gap));
        const colHeights = new Array(colCount).fill(0);

        visibleCards.forEach(card => {
            let minHeight = colHeights[0], colIndex = 0;
            for (let i = 1; i < colCount; i++) {
                if (colHeights[i] < minHeight) { minHeight = colHeights[i]; colIndex = i; }
            }
            card.style.position = 'absolute';
            card.style.left = `${colIndex * (cardWidth + gap)}px`;
            card.style.top = `${minHeight}px`;
            colHeights[colIndex] += card.getBoundingClientRect().height + gap;
        });
        parent.style.height = `${Math.max(...colHeights)}px`;
    }

    function resetNativeLayout() {
        // When all filters are cleared, we still need to re-layout all cards
        // The native masonry library may not respond to resize events alone
        const cards = document.querySelectorAll('.masonry-grid-item');
        const allCards = [];

        cards.forEach(card => {
            // First, show all cards
            card.style.display = '';
            card.style.opacity = '1';
            card.style.transform = 'scale(1)';
            allCards.push(card);
        });

        // Use our own masonry layout to properly position all cards
        // This ensures consistent behavior whether filtered or not
        setTimeout(() => {
            reflowMasonry(allCards);
        }, 50);
    }

    function applyFilter() {
        if (window.filterTimeout) clearTimeout(window.filterTimeout);
        window.filterTimeout = setTimeout(() => {
            const cards = document.querySelectorAll('.masonry-grid-item');
            const visibleCards = [];
            const hasActiveFilter = activeTypeFilter !== 'All' || activeGroupFilter !== 'All' || searchValue !== '';

            cards.forEach(card => {
                const cardType = card.dataset.cardType;
                const cardGroup = card.dataset.cardGroup;
                const cardText = (card.textContent || '').toLowerCase();

                const matchesType = activeTypeFilter === 'All' || cardType === activeTypeFilter;
                const matchesGroup = activeGroupFilter === 'All' || cardGroup === activeGroupFilter;
                const matchesSearch = !searchValue || cardText.includes(searchValue);

                if (matchesType && matchesGroup && matchesSearch) {
                    card.style.display = '';
                    card.style.opacity = '1';
                    card.style.transform = 'scale(1)';
                    visibleCards.push(card);
                } else {
                    card.style.display = 'none';
                }
            });

            if (hasActiveFilter) {
                reflowMasonry(visibleCards);
            } else {
                resetNativeLayout();
            }
        }, 50);
    }

    function processAllElements() {
        typeCounts.clear();
        groupCounts.clear();

        const gridCards = document.querySelectorAll('.masonry-grid-item');
        let needsRecheck = false;

        gridCards.forEach(card => {
            // Check if any images in this card are still loading
            const images = card.querySelectorAll('img');
            let hasLoadingImages = false;

            images.forEach(img => {
                if (!img.complete) {
                    hasLoadingImages = true;
                    // Set up listener to re-process when image loads (only once per image)
                    if (!img.dataset.loadListenerAdded) {
                        img.dataset.loadListenerAdded = 'true';
                        img.addEventListener('load', () => {
                            // Clear cached type to force re-detection
                            delete card.dataset.cardType;
                            // Schedule a re-process
                            if (window._youmindImageTimer) clearTimeout(window._youmindImageTimer);
                            window._youmindImageTimer = setTimeout(processAllElements, 200);
                        }, { once: true });
                    }
                }
            });

            // If images are loading, don't cache the type yet
            let cardType = card.dataset.cardType;
            let cardGroup = card.dataset.cardGroup;

            if (!cardType || (hasLoadingImages && cardType === 'Other')) {
                // Re-detect if no type cached, or if it's "Other" but images are loading
                cardType = detectType(card);
                if (!hasLoadingImages) {
                    card.dataset.cardType = cardType; // Only cache if images loaded
                }
            }
            if (!cardGroup) {
                cardGroup = detectGroup(card);
                card.dataset.cardGroup = cardGroup;
            }

            typeCounts.set(cardType, (typeCounts.get(cardType) || 0) + 1);
            groupCounts.set(cardGroup, (groupCounts.get(cardGroup) || 0) + 1);

            if (!card.dataset.hasChatButton) {
                if (card.querySelector('img') || card.textContent.trim().length > 0) {
                    processCard(card);
                }
            }

            if (hasLoadingImages) needsRecheck = true;
        });

        renderFilterBar();

        const listItems = document.querySelectorAll('li[data-entity-id]:not([data-has-chat-button])');
        listItems.forEach(processListItem);

        const askAiTextarea = document.querySelector('[data-ask-ai-textarea="true"]:not([data-drop-zone-initialized])');
        if (askAiTextarea) initializeDropZone(askAiTextarea);

        if (activeTypeFilter !== 'All' || activeGroupFilter !== 'All' || searchValue) {
            applyFilter();
        }

        // If some images are still loading, schedule another check
        if (needsRecheck) {
            if (window._youmindRecheckTimer) clearTimeout(window._youmindRecheckTimer);
            window._youmindRecheckTimer = setTimeout(processAllElements, 500);
        }
    }

    // 6. 真正的 SPA 页面变化监听 (兼容 React Router)
    function observePageChanges() {
        const targetNode = document.body;
        const config = { childList: true, subtree: true };

        const observer = new MutationObserver((mutationsList) => {
            let shouldProcess = false;
            for (const mutation of mutationsList) {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    shouldProcess = true;
                    break;
                }
            }
            if (shouldProcess) {
                if (window._youmindTimer) clearTimeout(window._youmindTimer);
                window._youmindTimer = setTimeout(processAllElements, 300); // Original was 300, instruction had 500, keeping original for consistency
            }
        });
        observer.observe(targetNode, config);

        const originalPushState = history.pushState;
        history.pushState = function () {
            originalPushState.apply(this, arguments);
            setTimeout(processAllElements, 500);
        };
        window.addEventListener('popstate', () => { setTimeout(processAllElements, 500); });

        processAllElements();
    }

    // 启动
    console.log('YouMind Plugin: Initializing Observer...');
    observePageChanges();
})();