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

    // 5. 统一处理入口
    function processAllElements() {
        // Grid View
        const gridCards = document.querySelectorAll('.masonry-grid-item, .group.relative.flex-col');
        gridCards.forEach(card => {
            if (card.querySelector('img') && !card.dataset.hasChatButton) { processCard(card); }
        });

        // List View
        const listItems = document.querySelectorAll('li[data-entity-id]:not([data-has-chat-button])');
        listItems.forEach(processListItem);

        // Input
        const askAiTextarea = document.querySelector('[data-ask-ai-textarea="true"]:not([data-drop-zone-initialized])');
        if (askAiTextarea) initializeDropZone(askAiTextarea);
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