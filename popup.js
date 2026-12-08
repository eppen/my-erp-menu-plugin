// 获取DOM元素
const toggleSwitch = document.getElementById('toggleSwitch');
const statusText = document.getElementById('statusText');
const headerPositionSelect = document.getElementById('headerPositionSelect');
const autoRefreshSwitch = document.getElementById('autoRefreshSwitch');

// 当前自动刷新开关状态（默认开启）
let autoRefreshEnabled = true;

// 从存储中读取开关状态，默认为true（启用）
function loadToggleState() {
  chrome.storage.sync.get(['menuModificationEnabled', 'headerActionsPosition', 'autoRefreshOpenedTab'], (result) => {
    const isEnabled = result.menuModificationEnabled !== false; // 默认为true
    const position = result.headerActionsPosition === 'left' ? 'left' : 'right';
    autoRefreshEnabled = result.autoRefreshOpenedTab !== false; // 默认为true
    headerPositionSelect.value = position;
    updateUI(isEnabled);
  });
}

// 更新UI显示
function updateUI(isEnabled) {
  if (isEnabled) {
    toggleSwitch.classList.add('active');
    statusText.textContent = '菜单调整已启用';
    statusText.style.color = '#2d8cf0';
  } else {
    toggleSwitch.classList.remove('active');
    statusText.textContent = '菜单调整已禁用';
    statusText.style.color = '#999';
  }
  headerPositionSelect.disabled = !isEnabled;
  autoRefreshSwitch.classList.toggle('active', autoRefreshEnabled);
  autoRefreshSwitch.style.opacity = isEnabled ? '1' : '0.5';
  autoRefreshSwitch.style.pointerEvents = isEnabled ? 'auto' : 'none';
}

// 切换开关状态
function toggleState() {
  chrome.storage.sync.get(['menuModificationEnabled'], (result) => {
    const currentState = result.menuModificationEnabled !== false;
    const newState = !currentState;
    
    chrome.storage.sync.set({ menuModificationEnabled: newState }, () => {
      updateUI(newState);
      
      // 通知content script状态变化
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, { 
            action: 'toggleMenuModification', 
            enabled: newState 
          });
        }
      });
    });
  });
}

// 顶栏按钮左右位置
function changeHeaderPosition() {
  const position = headerPositionSelect.value === 'left' ? 'left' : 'right';
  chrome.storage.sync.set({ headerActionsPosition: position }, () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'setHeaderActionsPosition',
          position: position
        });
      }
    });
  });
}

// 点已开页签自动刷新
function toggleAutoRefresh() {
  chrome.storage.sync.get(['autoRefreshOpenedTab'], (result) => {
    const currentState = result.autoRefreshOpenedTab !== false;
    const newState = !currentState;
    autoRefreshEnabled = newState;
    chrome.storage.sync.set({ autoRefreshOpenedTab: newState }, () => {
      chrome.storage.sync.get(['menuModificationEnabled'], (inner) => {
        updateUI(inner.menuModificationEnabled !== false);
      });
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, {
            action: 'setAutoRefreshOpenedTab',
            enabled: newState
          });
        }
      });
    });
  });
}

// 绑定点击事件
toggleSwitch.addEventListener('click', toggleState);
headerPositionSelect.addEventListener('change', changeHeaderPosition);
autoRefreshSwitch.addEventListener('click', toggleAutoRefresh);

// 页面加载时读取状态
loadToggleState();
