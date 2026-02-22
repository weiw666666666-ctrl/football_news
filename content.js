// 内容脚本 - 处理网页文本捕获和翻译结果显示

// 监听来自后台脚本的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'SHOW_TRANSLATION':
      showTranslationPopup(message.translation);
      break;
  }
});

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

// 监听选中文本事件
document.addEventListener('mouseup', () => {
  const selection = window.getSelection().toString().trim();
  if (selection.length > 0 && selection.length < 1000) { // 限制文本长度
    // 可以在这里添加悬浮翻译按钮
    showTranslationButton(selection);
  }
});

// 显示翻译按钮
function showTranslationButton(text) {
  // 移除已存在的翻译按钮
  const existingBtn = document.getElementById('translate-button');
  if (existingBtn) {
    existingBtn.remove();
  }
  
  // 创建翻译按钮
  const button = document.createElement('div');
  button.id = 'translate-button';
  button.textContent = '翻译';
  button.style.cssText = `
    position: fixed;
    background: #4CAF50;
    color: white;
    padding: 8px 16px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 14px;
    z-index: 999998;
    box-shadow: 0 2px 8px rgba(0,0,0,0.2);
  `;
  
  // 定位按钮到鼠标位置
  const selection = window.getSelection();
  if (selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    button.style.top = `${rect.bottom + window.scrollY + 10}px`;
    button.style.left = `${rect.left + window.scrollX}px`;
  }
  
  // 添加点击事件
  button.addEventListener('click', () => {
    // 发送翻译请求
    chrome.runtime.sendMessage(
      { type: 'TRANSLATE_TEXT', text },
      (response) => {
        if (response.success) {
          showTranslationPopup(response.translation);
        } else {
          alert('翻译失败: ' + response.error);
        }
      }
    );
    // 移除按钮
    button.remove();
  });
  
  // 添加到页面
  document.body.appendChild(button);
  
  // 点击其他地方移除按钮
  setTimeout(() => {
    document.addEventListener('click', function handler(e) {
      if (e.target !== button) {
        button.remove();
        document.removeEventListener('click', handler);
      }
    });
  }, 0);
}

// 翻译整个页面
function translatePage() {
  // 获取页面所有文本内容
  const pageText = document.body.innerText;
  
  // 发送翻译请求
  chrome.runtime.sendMessage(
    { type: 'TRANSLATE_TEXT', text: pageText },
    (response) => {
      if (response.success) {
        // 以弹框形式展示翻译结果
        alert('页面翻译结果：\n' + response.translation);
      } else {
        alert('翻译失败: ' + response.error);
      }
    }
  );
}