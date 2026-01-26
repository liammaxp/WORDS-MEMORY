// 后台管理系统
class AdminSystem {
  constructor() {
    this.isLoggedIn = false;
    this.init();
  }

  async init() {
    this.checkAdminAccount();
    this.bindEvents();
  }

  // 检查管理员账户是否存在，如果不存在则创建
  checkAdminAccount() {
    const adminAccount = localStorage.getItem("adminAccount");
    if (!adminAccount) {
      // 第一次使用，创建默认管理员账户
      const defaultAdmin = {
        username: "admin",
        password: "admin123",
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem("adminAccount", JSON.stringify(defaultAdmin));
      this.showLoginMessage(
        "首次登录：账户名：admin，密码：admin123（请妥善保管，无法找回）",
        "info"
      );
    }
  }

  // 绑定事件
  bindEvents() {
    // 登录表单
    document
      .getElementById("adminLoginForm")
      .addEventListener("submit", (e) => this.handleLogin(e));

    // 密码显示/隐藏
    document
      .getElementById("toggleAdminPassword")
      .addEventListener("click", () => this.togglePasswordVisibility());
  }

  // 处理登录
  async handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById("adminUsername").value.trim();
    const password = document.getElementById("adminPassword").value;

    if (!username || !password) {
      this.showLoginMessage("请输入账户名和密码", "error");
      return;
    }

    const adminAccount = localStorage.getItem("adminAccount");
    if (!adminAccount) {
      this.showLoginMessage("系统错误：未找到管理员账户", "error");
      return;
    }

    try {
      const admin = JSON.parse(adminAccount);

      if (admin.username === username && admin.password === password) {
        // 登录成功
        this.isLoggedIn = true;
        sessionStorage.setItem("adminLoggedIn", "true");
        this.showAdminPanel();
        this.loadData();
      } else {
        this.showLoginMessage("账户名或密码错误", "error");
        document.getElementById("adminPassword").value = "";
      }
    } catch (error) {
      console.error("Error parsing admin account:", error);
      this.showLoginMessage("系统错误", "error");
    }
  }

  // 切换密码显示/隐藏
  togglePasswordVisibility() {
    const passwordInput = document.getElementById("adminPassword");
    const toggleButton = document.getElementById("toggleAdminPassword");
    const icon = toggleButton.querySelector("i");

    if (passwordInput.type === "password") {
      passwordInput.type = "text";
      icon.classList.remove("fa-eye");
      icon.classList.add("fa-eye-slash");
    } else {
      passwordInput.type = "password";
      icon.classList.remove("fa-eye-slash");
      icon.classList.add("fa-eye");
    }
  }

  // 显示管理面板
  showAdminPanel() {
    document.getElementById("loginBox").style.display = "none";
    document.getElementById("adminPanel").style.display = "block";
  }

  // 显示登录界面
  showLoginBox() {
    document.getElementById("loginBox").style.display = "block";
    document.getElementById("adminPanel").style.display = "none";
    document.getElementById("adminLoginForm").reset();
  }

  // 加载数据
  async loadData() {
    const words = await dataManager.getWords();
    const users = await dataManager.getUsers();

    // 更新统计
    this.updateStats(words, users);

    // 更新用户列表
    this.updateUserList(users);
  }

  // 更新统计信息
  updateStats(words, users) {
    document.getElementById("totalWords").textContent = words.length;

    // 过滤掉默认管理员账户
    const realUsers = users.filter(
      (u) => u.username !== "admin" || u.email !== "admin@example.com"
    );
    document.getElementById("totalUsers").textContent = realUsers.length;

    // 统计语言种类
    const languages = new Set(words.map((w) => w.language));
    document.getElementById("totalLanguages").textContent = languages.size;
  }

  // 更新用户列表
  updateUserList(users) {
    const userList = document.getElementById("userList");

    // 过滤掉默认管理员账户
    const realUsers = users.filter(
      (u) => u.username !== "admin" || u.email !== "admin@example.com"
    );

    if (realUsers.length === 0) {
      userList.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-users"></i>
          <p>暂无用户</p>
        </div>
      `;
      return;
    }

    userList.innerHTML = realUsers
      .map((user) => {
        const date = new Date(user.createdAt).toLocaleDateString("zh-CN");
        return `
          <div class="user-item">
            <div class="user-info">
              <div class="user-name">
                <i class="fas fa-user-circle"></i> ${user.username}
              </div>
              <div class="user-email">${user.email}</div>
              <div class="user-date">注册时间：${date}</div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // 导出完整数据
  async exportAllData() {
    try {
      await dataManager.exportAllData();
      this.showMessage("完整数据导出成功！", "success");
    } catch (error) {
      console.error("Export error:", error);
      this.showMessage("导出失败", "error");
    }
  }

  // 仅导出单词数据
  async exportWordsOnly() {
    try {
      const words = await dataManager.getWords();
      if (words.length === 0) {
        this.showMessage("没有单词数据可导出", "error");
        return;
      }

      const dataStr = JSON.stringify(words, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(dataBlob);
      link.download = `words_${new Date().toISOString().split("T")[0]}.json`;
      link.click();

      this.showMessage("单词数据导出成功！", "success");
    } catch (error) {
      console.error("Export error:", error);
      this.showMessage("导出失败", "error");
    }
  }

  // 仅导出用户数据
  async exportUsersOnly() {
    try {
      const users = await dataManager.getUsers();
      // 过滤掉默认管理员账户
      const realUsers = users.filter(
        (u) => u.username !== "admin" || u.email !== "admin@example.com"
      );

      if (realUsers.length === 0) {
        this.showMessage("没有用户数据可导出", "error");
        return;
      }

      const dataStr = JSON.stringify(realUsers, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });

      const link = document.createElement("a");
      link.href = URL.createObjectURL(dataBlob);
      link.download = `users_${new Date().toISOString().split("T")[0]}.json`;
      link.click();

      this.showMessage("用户数据导出成功！", "success");
    } catch (error) {
      console.error("Export error:", error);
      this.showMessage("导出失败", "error");
    }
  }

  // 退出登录
  logout() {
    if (confirm("确定要退出登录吗？")) {
      this.isLoggedIn = false;
      sessionStorage.removeItem("adminLoggedIn");
      this.showLoginBox();
      document.getElementById("adminLoginMessage").classList.remove("show");
    }
  }

  // 显示登录消息
  showLoginMessage(message, type = "info") {
    const messageEl = document.getElementById("adminLoginMessage");
    messageEl.textContent = message;
    messageEl.className = `login-message ${type} show`;

    setTimeout(() => {
      messageEl.classList.remove("show");
    }, 5000);
  }

  // 显示消息（在管理面板中）
  showMessage(message, type = "info") {
    // 创建一个临时消息元素
    const messageEl = document.createElement("div");
    messageEl.className = `login-message ${type} show`;
    messageEl.textContent = message;
    messageEl.style.position = "fixed";
    messageEl.style.top = "20px";
    messageEl.style.right = "20px";
    messageEl.style.zIndex = "10000";
    messageEl.style.minWidth = "200px";

    document.body.appendChild(messageEl);

    setTimeout(() => {
      messageEl.classList.remove("show");
      setTimeout(() => {
        document.body.removeChild(messageEl);
      }, 300);
    }, 3000);
  }
}

// 初始化后台系统
const adminSystem = new AdminSystem();

// 检查是否已登录
window.addEventListener("DOMContentLoaded", () => {
  const isLoggedIn = sessionStorage.getItem("adminLoggedIn");
  if (isLoggedIn === "true") {
    adminSystem.isLoggedIn = true;
    adminSystem.showAdminPanel();
    adminSystem.loadData();
  }
});



