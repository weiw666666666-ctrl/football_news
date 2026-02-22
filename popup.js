// 加载设置
document.addEventListener('DOMContentLoaded', () => {
  // 获取设置
  chrome.runtime.sendMessage(
    { type: 'GET_SETTINGS' },
    (response) => {
      if (response && response.settings) {
        document.getElementById('api-key').value = response.settings.apiKey || '';
        document.getElementById('target-language').value = response.settings.targetLanguage || 'zh-CN';
        document.getElementById('source-language').value = response.settings.sourceLanguage || 'auto';
      }
    }
  );
  
  // 翻译按钮点击事件
  document.getElementById('translate-btn').addEventListener('click', () => {
    const text = document.getElementById('translate-text').value.trim();
    if (!text) {
      showStatus('请输入要翻译的文本', 'error');
      return;
    }
    
    const sourceLanguage = document.getElementById('source-language').value;
    const targetLanguage = document.getElementById('target-language').value;
    
    chrome.runtime.sendMessage(
      { type: 'TRANSLATE_TEXT', text, sourceLanguage, targetLanguage },
      (response) => {
        if (response && response.success) {
          alert('翻译结果：\n' + response.translation);
        } else {
          showStatus('翻译失败: ' + (response ? response.error : '未知错误'), 'error');
        }
      }
    );
  });
  
  // 翻译页面按钮点击事件
  document.getElementById('translate-page-btn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          function: translatePage
        });
      }
    });
  });
  
  // 保存设置按钮点击事件
  document.getElementById('save-settings-btn').addEventListener('click', () => {
    console.log('保存按钮被点击');
    const settings = {
      apiKey: document.getElementById('api-key').value,
      targetLanguage: document.getElementById('target-language').value,
      sourceLanguage: document.getElementById('source-language').value
    };
    console.log('要保存的设置:', settings);
    
    chrome.runtime.sendMessage(
      { type: 'SAVE_SETTINGS', settings },
      (response) => {
        console.log('保存设置的响应:', response);
        if (response && response.success) {
          showStatus('设置保存成功', 'success');
        } else {
          showStatus('设置保存失败: ' + (response ? response.error : '未知错误'), 'error');
        }
      }
    );
  });
});

// 显示状态信息
function showStatus(message, type) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = `status ${type}`;
  status.style.display = 'block';
  
  // 3秒后隐藏
  setTimeout(() => {
    status.style.display = 'none';
  }, 3000);
}

// 翻译页面函数
function translatePage() {
  // 获取页面所有文本内容
  const pageText = document.body.innerText;
  
  // 发送翻译请求
  chrome.runtime.sendMessage(
    { type: 'TRANSLATE_TEXT', text: pageText },
    (response) => {
      if (response && response.success) {
        // 直接以弹框形式展示翻译结果
        alert('页面翻译结果：\n' + response.translation);
      } else {
        alert('翻译失败: ' + (response ? response.error : '未知错误'));
      }
    }
  );
}