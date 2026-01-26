// 数据管理模块 - 统一的数据存储接口
// 当前使用 LocalStorage，后续可轻松切换到服务器 API

class DataManager {
  constructor() {
    this.storageType = "localStorage"; // 可选: "localStorage", "file", "server"
    this.dataFile = "data.json"; // 数据文件名
  }

  // 初始化数据文件
  async init() {
    if (this.storageType === "file") {
      await this.loadFromFile();
    }
  }

  // 获取当前用户ID
  getCurrentUserId() {
    const currentUser = sessionStorage.getItem("currentUser");
    if (currentUser) {
      try {
        const user = JSON.parse(currentUser);
        return user.id;
      } catch (error) {
        console.error("Error parsing current user:", error);
      }
    }
    return null;
  }

  // 获取单词数据（自动关联当前用户）
  async getWords(userId = null) {
    const targetUserId = userId || this.getCurrentUserId();
    if (!targetUserId) {
      console.warn("No user ID available, returning empty words array");
      return [];
    }

    if (this.storageType === "localStorage") {
      return this.getWordsFromLocalStorage(targetUserId);
    } else if (this.storageType === "file") {
      return await this.getWordsFromFile(targetUserId);
    } else if (this.storageType === "server") {
      return await this.getWordsFromServer(targetUserId);
    }
    return [];
  }

  // 保存单词数据（自动关联当前用户）
  async saveWords(words, userId = null) {
    const targetUserId = userId || this.getCurrentUserId();
    if (!targetUserId) {
      console.error("No user ID available, cannot save words");
      return false;
    }

    // 确保所有单词都关联到当前用户
    words = words.map(word => ({
      ...word,
      userId: targetUserId
    }));

    if (this.storageType === "localStorage") {
      this.saveWordsToLocalStorage(words, targetUserId);
    } else if (this.storageType === "file") {
      await this.saveWordsToFile(words, targetUserId);
    } else if (this.storageType === "server") {
      await this.saveWordsToServer(words, targetUserId);
    }
    return true;
  }

  // 获取用户数据
  async getUsers() {
    if (this.storageType === "localStorage") {
      return this.getUsersFromLocalStorage();
    } else if (this.storageType === "file") {
      return await this.getUsersFromFile();
    } else if (this.storageType === "server") {
      return await this.getUsersFromServer();
    }
    return [];
  }

  // 保存用户数据
  async saveUsers(users) {
    if (this.storageType === "localStorage") {
      this.saveUsersToLocalStorage(users);
    } else if (this.storageType === "file") {
      await this.saveUsersToFile(users);
    } else if (this.storageType === "server") {
      await this.saveUsersToServer(users);
    }
  }

  // ========== LocalStorage 方法 ==========
  getWordsFromLocalStorage(userId) {
    if (!userId) return [];

    // 尝试从新格式（按用户ID）加载
    const userKey = `wordMemoryWords_${userId}`;
    const saved = localStorage.getItem(userKey);
    
    if (saved) {
      try {
        const words = JSON.parse(saved);
        // 确保所有单词都有userId
        return words.map(word => ({
          ...word,
          userId: userId
        }));
      } catch (error) {
        console.error("Error loading words from localStorage:", error);
        return [];
      }
    }

    // 如果没有找到，尝试迁移旧格式数据
    const oldData = this.migrateOldWordsData(userId);
    if (oldData.length > 0) {
      this.saveWordsToLocalStorage(oldData, userId);
      return oldData;
    }

    return [];
  }

  saveWordsToLocalStorage(words, userId) {
    if (!userId) {
      console.error("Cannot save words without user ID");
      return;
    }

    // 确保所有单词都关联到正确的用户
    const userWords = words
      .filter(word => word.userId === userId)
      .map(word => ({
        ...word,
        userId: userId
      }));

    const userKey = `wordMemoryWords_${userId}`;
    localStorage.setItem(userKey, JSON.stringify(userWords));
  }

  // 迁移旧格式数据（兼容性处理）
  migrateOldWordsData(userId) {
    const oldKey = "wordMemoryWords";
    const oldSaved = localStorage.getItem(oldKey);
    
    if (oldSaved) {
      try {
        const oldWords = JSON.parse(oldSaved);
        if (Array.isArray(oldWords) && oldWords.length > 0) {
          // 检查是否已经有userId字段
          const hasUserId = oldWords.some(word => word.userId);
          
          if (!hasUserId) {
            // 旧格式数据，为所有单词添加userId
            // 如果当前用户是admin（id=1），则迁移所有数据
            // 否则只迁移空数组（新用户）
            const migratedWords = userId === 1 
              ? oldWords.map(word => ({
                  ...word,
                  userId: userId
                }))
              : [];
            
            // 如果迁移了数据，删除旧数据
            if (migratedWords.length > 0) {
              localStorage.removeItem(oldKey);
            }
            
            return migratedWords;
          }
        }
      } catch (error) {
        console.error("Error migrating old words data:", error);
      }
    }
    
    return [];
  }

  getUsersFromLocalStorage() {
    const saved = localStorage.getItem("wordMemoryUsers");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (error) {
        console.error("Error loading users from localStorage:", error);
        return this.getDefaultUsers();
      }
    }
    return this.getDefaultUsers();
  }

  saveUsersToLocalStorage(users) {
    localStorage.setItem("wordMemoryUsers", JSON.stringify(users));
  }

  // ========== 文件方法 ==========
  async loadFromFile() {
    try {
      const response = await fetch(this.dataFile);
      if (response.ok) {
        const data = await response.json();
        // 将文件数据同步到 LocalStorage（作为缓存）
        if (data.words) {
          this.saveWordsToLocalStorage(data.words);
        }
        if (data.users) {
          this.saveUsersToLocalStorage(data.users);
        }
        return data;
      }
    } catch (error) {
      console.warn("无法从文件加载数据，使用默认数据:", error);
    }
    return null;
  }

  async getWordsFromFile(userId) {
    try {
      const response = await fetch(this.dataFile);
      if (response.ok) {
        const data = await response.json();
        const allWords = data.words || [];
        // 过滤出当前用户的单词
        return allWords.filter(word => word.userId === userId);
      }
    } catch (error) {
      console.error("Error loading words from file:", error);
    }
    return this.getWordsFromLocalStorage(userId); // 回退到 LocalStorage
  }

  async saveWordsToFile(words, userId) {
    // 注意：纯前端无法直接写入文件，需要用户下载
    // 这里我们更新 LocalStorage 并提示用户导出
    this.saveWordsToLocalStorage(words);
    
    // 尝试使用 File System Access API（如果支持）
    if ("showSaveFilePicker" in window) {
      try {
        const fileHandle = await window.showSaveFilePicker({
          suggestedName: this.dataFile,
          types: [{
            description: "JSON files",
            accept: { "application/json": [".json"] }
          }]
        });
        
        const allData = await this.getAllData();
        const writable = await fileHandle.createWritable();
        await writable.write(JSON.stringify(allData, null, 2));
        await writable.close();
        
        return true;
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Error saving to file:", error);
        }
      }
    }
    
    return false;
  }

  async getUsersFromFile() {
    try {
      const response = await fetch(this.dataFile);
      if (response.ok) {
        const data = await response.json();
        return data.users || this.getDefaultUsers();
      }
    } catch (error) {
      console.error("Error loading users from file:", error);
    }
    return this.getUsersFromLocalStorage(); // 回退到 LocalStorage
  }

  async saveUsersToFile(users) {
    this.saveUsersToLocalStorage(users);
    
    if ("showSaveFilePicker" in window) {
      try {
        const fileHandle = await window.showSaveFilePicker({
          suggestedName: this.dataFile,
          types: [{
            description: "JSON files",
            accept: { "application/json": [".json"] }
          }]
        });
        
        const allData = await this.getAllData();
        const writable = await fileHandle.createWritable();
        await writable.write(JSON.stringify(allData, null, 2));
        await writable.close();
        
        return true;
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Error saving to file:", error);
        }
      }
    }
    
    return false;
  }

  // ========== 服务器方法 ==========
  async getWordsFromServer(userId) {
    try {
      const token = this.getAuthToken();
      if (!token) {
        console.warn("No auth token available");
        return [];
      }

      const apiUrl = this.getApiBaseUrl();
      const response = await fetch(`${apiUrl}/api/words`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });
      
      if (response.status === 401) {
        // Token过期，清除用户信息
        sessionStorage.removeItem("currentUser");
        window.location.href = "login.html";
        return [];
      }
      
      if (response.ok) {
        const data = await response.json();
        return data.words || [];
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error("Error loading words:", errorData);
      }
    } catch (error) {
      console.error("Error loading words from server:", error);
    }
    return [];
  }

  async saveWordsToServer(words, userId) {
    try {
      const token = this.getAuthToken();
      if (!token) {
        console.error("No auth token available");
        return false;
      }

      const apiUrl = this.getApiBaseUrl();
      const response = await fetch(`${apiUrl}/api/words`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ words })
      });
      
      if (response.status === 401) {
        sessionStorage.removeItem("currentUser");
        window.location.href = "login.html";
        return false;
      }
      
      if (response.ok) {
        const data = await response.json();
        console.log("Words saved:", data);
        return true;
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error("Error saving words:", errorData);
        return false;
      }
    } catch (error) {
      console.error("Error saving words to server:", error);
      return false;
    }
  }

  async getUsersFromServer() {
    // 用户数据通常由后端管理，前端不需要获取所有用户
    // 如果需要，可以通过管理员API获取
    return this.getDefaultUsers();
  }

  async saveUsersToServer(users) {
    // 用户注册和更新通过认证API处理，不需要此方法
    return false;
  }

  // ========== 辅助方法 ==========
  getAuthToken() {
    const currentUser = sessionStorage.getItem("currentUser");
    if (currentUser) {
      try {
        const user = JSON.parse(currentUser);
        return user.access_token || user.token || "";
      } catch (error) {
        console.error("Error parsing current user:", error);
      }
    }
    return "";
  }

  // 获取API基础URL
  getApiBaseUrl() {
    // 优先使用环境变量，否则使用默认值
    const apiUrl = localStorage.getItem("apiBaseUrl") || 
                   window.API_BASE_URL || 
                   "http://localhost:5000";
    return apiUrl.replace(/\/$/, ""); // 移除末尾斜杠
  }

  // 设置API基础URL
  setApiBaseUrl(url) {
    localStorage.setItem("apiBaseUrl", url);
  }

  async getAllData(userId = null) {
    const targetUserId = userId || this.getCurrentUserId();
    const words = await this.getWords(targetUserId);
    const users = await this.getUsers();
    return {
      words,
      users,
      userId: targetUserId,
      version: "2.0", // 升级版本号，表示支持多用户
      lastUpdated: new Date().toISOString()
    };
  }

  getDefaultUsers() {
    return [
      {
        id: 1,
        username: "admin",
        email: "admin@example.com",
        password: "admin123",
        securityQuestions: [
          {
            question: "您第一只宠物的名字是什么？",
            answer: "admin",
          },
        ],
        createdAt: new Date().toISOString(),
      },
    ];
  }

  // 导出当前用户的数据到文件
  async exportAllData() {
    const userId = this.getCurrentUserId();
    if (!userId) {
      console.error("No user ID available for export");
      return false;
    }

    const data = await this.getAllData(userId);
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    
    const link = document.createElement("a");
    link.href = URL.createObjectURL(dataBlob);
    const username = data.users?.find(u => u.id === userId)?.username || "user";
    link.download = `word_memory_data_${username}_${new Date().toISOString().split("T")[0]}.json`;
    link.click();
    
    return true;
  }

  // 从文件导入数据（只导入当前用户的单词）
  async importAllData(file) {
    if (!file) return false;

    const userId = this.getCurrentUserId();
    if (!userId) {
      console.error("No user ID available for import");
      return false;
    }

    const reader = new FileReader();
    return new Promise((resolve, reject) => {
      reader.onload = async (e) => {
        try {
          const data = JSON.parse(e.target.result);
          
          // 导入用户数据（如果是管理员导入完整数据）
          if (data.users && Array.isArray(data.users)) {
            await this.saveUsers(data.users);
          }
          
          // 导入单词数据
          if (data.words && Array.isArray(data.words)) {
            // 如果导入的数据包含userId，只导入属于当前用户的单词
            // 如果导入的数据没有userId（旧格式），则全部导入给当前用户
            const wordsToImport = data.words
              .filter(word => {
                // 如果没有userId字段，说明是旧格式，导入给当前用户
                // 如果有userId字段，只导入属于当前用户的
                return !word.userId || word.userId === userId;
              })
              .map(word => ({
                ...word,
                userId: userId // 确保所有导入的单词都关联到当前用户
              }));
            
            if (wordsToImport.length > 0) {
              // 获取现有单词，合并导入的单词
              const existingWords = await this.getWords(userId);
              const mergedWords = [...existingWords];
              
              // 避免重复导入（基于word + language + userId）
              wordsToImport.forEach(newWord => {
                const exists = mergedWords.some(existing => 
                  existing.word.toLowerCase() === newWord.word.toLowerCase() &&
                  existing.language === newWord.language &&
                  existing.userId === newWord.userId
                );
                if (!exists) {
                  mergedWords.push(newWord);
                }
              });
              
              await this.saveWords(mergedWords, userId);
            }
          }
          
          resolve(true);
        } catch (error) {
          console.error("Error importing data:", error);
          reject(error);
        }
      };
      
      reader.onerror = () => reject(new Error("文件读取失败"));
      reader.readAsText(file);
    });
  }

  // 切换到服务器模式
  setStorageType(type) {
    if (["localStorage", "file", "server"].includes(type)) {
      this.storageType = type;
      localStorage.setItem("dataStorageType", type);
    }
  }

  // 获取当前存储类型
  getStorageType() {
    const saved = localStorage.getItem("dataStorageType");
    return saved || this.storageType;
  }
}

// 创建全局数据管理器实例
const dataManager = new DataManager();

// 初始化时加载存储类型设置
dataManager.storageType = dataManager.getStorageType();



