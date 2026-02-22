// 豆包API配置
const DOBAO_API_KEY = ''; // 用户需要在设置中配置
const DOBAO_API_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

// 存储用户设置
let userSettings = {
  apiKey: '',
  targetLanguage: 'zh-CN',
  sourceLanguage: 'auto'
};

// 加载用户设置
chrome.storage.local.get(['userSettings'], (result) => {
  if (result.userSettings) {
    userSettings = { ...userSettings, ...result.userSettings };
  }
});

// 监听消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'TRANSLATE_TEXT':
      translateText(message.text, message.sourceLanguage, message.targetLanguage)
        .then(translation => {
          sendResponse({ success: true, translation });
        })
        .catch(error => {
          sendResponse({ success: false, error: error.message });
        });
      return true; // 保持消息通道打开
      
    case 'SAVE_SETTINGS':
      try {
        userSettings = { ...userSettings, ...message.settings };
        chrome.storage.local.set({ userSettings }, () => {
          console.log('设置保存成功:', userSettings);
          sendResponse({ success: true });
        });
      } catch (error) {
        console.error('保存设置失败:', error);
        sendResponse({ success: false, error: error.message });
      }
      return true;
      
    case 'GET_SETTINGS':
      sendResponse({ settings: userSettings });
      return true;
  }
});

// 清除现有右键菜单并创建新菜单
chrome.contextMenus.removeAll(() => {
  // 创建右键菜单
  chrome.contextMenus.create({
    id: 'translate-selection',
    title: '翻译选中文本',
    contexts: ['selection']
  });
});

// 监听右键菜单点击
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'translate-selection' && info.selectionText) {
    translateText(info.selectionText, 'auto', userSettings.targetLanguage)
      .then(translation => {
        chrome.scripting.executeScript({
          target: { tabId: tab.id },
          function: showTranslationPopup, 
          args: [translation]
        });
      })
      .catch(error => {
        console.error('翻译失败:', error);
      });
  }
});

// 翻译文本函数
async function translateText(text, sourceLanguage, targetLanguage) {
  if (!userSettings.apiKey) {
    throw new Error('请先在设置中配置豆包API密钥');
  }

  try {
    const response = await fetch(DOBAO_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userSettings.apiKey}`
      },
      body: JSON.stringify({
        model: 'doubao-seed-2-0-lite-260215',
        messages: [
          {
            role: 'system',
            content: `你是一个专业的翻译助手，请将${sourceLanguage === 'auto' ? '检测到的' : sourceLanguage}语言文本翻译为${targetLanguage}，保持原文意思的同时，使翻译结果流畅自然。`
          },
          {
            role: 'user',
            content: `请翻译以下文本：\n${text}`
          }
        ],
        temperature: 0.3
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`API请求失败: ${response.statusText} - ${errorData.error?.message || '未知错误'}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('翻译错误:', error);
    throw error;
  }
}

// 显示翻译弹窗
function showTranslationPopup(translation) {
  // 创建弹窗元素
  const popup = document.createElement('div');
  popup.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: white;
    border: 1px solid #ddd;
    border-radius: 8px;
    padding: 16px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    max-width: 400px;
    z-index: 999999;
    font-family: Arial, sans-serif;
  `;
  
  // 添加翻译内容
  const content = document.createElement('div');
  content.textContent = translation;
  content.style.marginBottom = '12px';
  
  // 添加关闭按钮
  const closeBtn = document.createElement('button');
  closeBtn.textContent = '关闭';
  closeBtn.style.cssText = `
    background: #f0f0f0;
    border: none;
    border-radius: 4px;
    padding: 6px 12px;
    cursor: pointer;
    font-size: 14px;
  `;
  
  closeBtn.addEventListener('click', () => {
    popup.remove();
  });
  
  // 组装弹窗
  popup.appendChild(content);
  popup.appendChild(closeBtn);
  
  // 添加到页面
  document.body.appendChild(popup);
  
  // 30秒后自动关闭
  setTimeout(() => {
    if (popup.parentNode) {
      popup.remove();
    }
  }, 30000);
}