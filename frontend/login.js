// 登录系统 JavaScript
class LoginSystem {
  constructor() {
    this.users = [];
    this.useServerMode = this.checkServerMode();
    this.apiBaseUrl = this.getApiBaseUrl();
    this.init();
  }

  // 检查是否使用服务器模式
  checkServerMode() {
    const storageType = localStorage.getItem("dataStorageType");
    return storageType === "server";
  }

  // 获取API基础URL
  getApiBaseUrl() {
    return localStorage.getItem("apiBaseUrl") || 
           window.API_BASE_URL || 
           "http://localhost:5000";
  }

  async init() {
    if (!this.useServerMode) {
      this.users = await this.loadUsers();
    }
    this.bindEvents();
    this.checkRememberedUser();
  }

  // 绑定事件监听器
  bindEvents() {
    // 登录表单提交
    document
      .getElementById("loginForm")
      .addEventListener("submit", (e) => this.handleLogin(e));

    // 注册表单提交
    document
      .getElementById("registerForm")
      .addEventListener("submit", (e) => this.handleRegister(e));

    // 密码显示/隐藏切换
    document
      .getElementById("togglePassword")
      .addEventListener("click", () => this.togglePasswordVisibility());

    // 注册链接
    document.getElementById("registerLink").addEventListener("click", (e) => {
      e.preventDefault();
      this.showRegisterModal();
    });

    // 关闭模态框
    document.querySelector(".close-modal").addEventListener("click", () => {
      this.hideRegisterModal();
    });

    // 点击模态框外部关闭
    document.getElementById("registerModal").addEventListener("click", (e) => {
      if (e.target.id === "registerModal") {
        this.hideRegisterModal();
      }
    });

    // 忘记密码
    document.getElementById("forgotPassword").addEventListener("click", (e) => {
      e.preventDefault();
      this.showForgotPasswordModal();
    });

    // 关闭忘记密码模态框
    document
      .querySelector(".close-modal-forgot")
      .addEventListener("click", () => {
        this.hideForgotPasswordModal();
      });

    // 点击忘记密码模态框外部关闭
    document
      .getElementById("forgotPasswordModal")
      .addEventListener("click", (e) => {
        if (e.target.id === "forgotPasswordModal") {
          this.hideForgotPasswordModal();
        }
      });

    // 忘记密码表单提交
    document
      .getElementById("forgotPasswordForm")
      .addEventListener("submit", (e) => this.handleForgotPassword(e));

    // 邮箱输入时自动查找密保问题
    document
      .getElementById("forgotEmail")
      .addEventListener("blur", () => this.loadSecurityQuestion());
  }

  // 处理登录
  async handleLogin(e) {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const rememberMe = document.getElementById("rememberMe").checked;

    // 验证输入
    if (!username || !password) {
      this.showMessage("请输入用户名和密码", "error");
      return;
    }

    // 如果使用服务器模式
    if (this.useServerMode) {
      try {
        const apiUrl = this.apiBaseUrl;
        const response = await fetch(`${apiUrl}/api/auth/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (response.ok) {
          // 登录成功
          const userData = {
            id: data.user.id,
            username: data.user.username,
            email: data.user.email,
            access_token: data.access_token
          };
          this.setCurrentUser(userData, rememberMe);
          this.showMessage("登录成功！正在跳转...", "success");

          setTimeout(() => {
            window.location.href = "index.html";
          }, 1000);
        } else {
          this.showMessage(data.error || "登录失败", "error");
          document.getElementById("password").value = "";
        }
      } catch (error) {
        console.error("登录错误:", error);
        this.showMessage("网络错误，请检查服务器连接", "error");
      }
      return;
    }

    // 本地模式：查找用户
    const user = this.users.find(
      (u) => u.username === username && u.password === password
    );

    if (user) {
      // 登录成功
      this.setCurrentUser(user, rememberMe);
      this.showMessage("登录成功！正在跳转...", "success");

      // 延迟跳转，让用户看到成功消息
      setTimeout(() => {
        window.location.href = "index.html";
      }, 1000);
    } else {
      // 登录失败
      this.showMessage("用户名或密码错误", "error");
      document.getElementById("password").value = "";
    }
  }

  // 处理注册
  async handleRegister(e) {
    e.preventDefault();

    const username = document.getElementById("regUsername").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("regConfirmPassword").value;

    // 如果使用服务器模式
    if (this.useServerMode) {
      // 验证输入
      if (username.length < 3 || username.length > 20) {
        this.showRegisterMessage("用户名长度必须在3-20个字符之间", "error");
        return;
      }

      if (!this.isValidEmail(email)) {
        this.showRegisterMessage("请输入有效的邮箱地址", "error");
        return;
      }

      if (password.length < 6) {
        this.showRegisterMessage("密码长度至少为6个字符", "error");
        return;
      }

      if (password !== confirmPassword) {
        this.showRegisterMessage("两次输入的密码不一致", "error");
        return;
      }

      // 收集所有密保问题
      const securityQuestions = [];
      const questionItems = document.querySelectorAll(".security-question-item");

      if (questionItems.length === 0) {
        this.showRegisterMessage("请至少设置一个密保问题", "error");
        return;
      }

      for (const item of questionItems) {
        const questionInput = item.querySelector(".security-question-input");
        const answerInput = item.querySelector(".security-answer-input");

        const question = questionInput.value.trim();
        const answer = answerInput.value.trim().toLowerCase();

        if (!question || !answer) {
          this.showRegisterMessage("请完整填写所有密保问题和答案", "error");
          return;
        }

        if (question.length < 5) {
          this.showRegisterMessage("密保问题至少需要5个字符", "error");
          return;
        }

        if (answer.length < 2) {
          this.showRegisterMessage("密保答案至少需要2个字符", "error");
          return;
        }

        if (securityQuestions.find((sq) => sq.question === question)) {
          this.showRegisterMessage("不能设置重复的密保问题", "error");
          return;
        }

        securityQuestions.push({ question, answer });
      }

      if (securityQuestions.length > 5) {
        this.showRegisterMessage("最多只能设置5个密保问题", "error");
        return;
      }

      // 调用服务器API注册
      try {
        const apiUrl = this.apiBaseUrl;
        const response = await fetch(`${apiUrl}/api/auth/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            username,
            email,
            password,
            securityQuestions
          })
        });

        const data = await response.json();

        if (response.ok) {
          this.showRegisterMessage("注册成功！请登录", "success");
          document.getElementById("registerForm").reset();

          // 延迟关闭模态框并填充登录表单
          setTimeout(() => {
            this.hideRegisterModal();
            document.getElementById("username").value = username;
            document.getElementById("password").focus();
          }, 1500);
        } else {
          this.showRegisterMessage(data.error || "注册失败", "error");
        }
      } catch (error) {
        console.error("注册错误:", error);
        this.showRegisterMessage("网络错误，请检查服务器连接", "error");
      }
      return;
    }

    // 本地模式：原有逻辑

    // 验证输入
    if (username.length < 3 || username.length > 20) {
      this.showRegisterMessage("用户名长度必须在3-20个字符之间", "error");
      return;
    }

    if (!this.isValidEmail(email)) {
      this.showRegisterMessage("请输入有效的邮箱地址", "error");
      return;
    }

    if (password.length < 6) {
      this.showRegisterMessage("密码长度至少为6个字符", "error");
      return;
    }

    if (password !== confirmPassword) {
      this.showRegisterMessage("两次输入的密码不一致", "error");
      return;
    }

    // 检查用户名是否已存在
    if (this.users.find((u) => u.username === username)) {
      this.showRegisterMessage("用户名已存在，请选择其他用户名", "error");
      return;
    }

    // 检查邮箱是否已存在
    if (this.users.find((u) => u.email === email)) {
      this.showRegisterMessage("该邮箱已被注册", "error");
      return;
    }

    // 收集所有密保问题
    const securityQuestions = [];
    const questionItems = document.querySelectorAll(".security-question-item");

    if (questionItems.length === 0) {
      this.showRegisterMessage("请至少设置一个密保问题", "error");
      return;
    }

    for (const item of questionItems) {
      const questionInput = item.querySelector(".security-question-input");
      const answerInput = item.querySelector(".security-answer-input");

      const question = questionInput.value.trim();
      const answer = answerInput.value.trim().toLowerCase();

      if (!question || !answer) {
        this.showRegisterMessage("请完整填写所有密保问题和答案", "error");
        return;
      }

      if (question.length < 5) {
        this.showRegisterMessage("密保问题至少需要5个字符", "error");
        return;
      }

      if (question.length > 100) {
        this.showRegisterMessage("密保问题不能超过100个字符", "error");
        return;
      }

      if (answer.length < 2) {
        this.showRegisterMessage("密保答案至少需要2个字符", "error");
        return;
      }

      // 检查是否有重复的问题
      if (securityQuestions.find((sq) => sq.question === question)) {
        this.showRegisterMessage("不能设置重复的密保问题", "error");
        return;
      }

      securityQuestions.push({
        question,
        answer, // 实际应用中应该加密
      });
    }

    if (securityQuestions.length > 5) {
      this.showRegisterMessage("最多只能设置5个密保问题", "error");
      return;
    }

    // 创建新用户
    const newUser = {
      id: Date.now(),
      username,
      email,
      password, // 实际应用中应该加密
      securityQuestions, // 改为数组
      createdAt: new Date().toISOString(),
    };

    this.users.push(newUser);
    this.saveUsers();

    this.showRegisterMessage("注册成功！请登录", "success");

    // 清空注册表单
    document.getElementById("registerForm").reset();

    // 延迟关闭模态框并填充登录表单
    setTimeout(() => {
      this.hideRegisterModal();
      document.getElementById("username").value = username;
      document.getElementById("password").focus();
    }, 1500);
  }

  // 切换密码显示/隐藏
  togglePasswordVisibility() {
    const passwordInput = document.getElementById("password");
    const toggleButton = document.getElementById("togglePassword");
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

  // 显示注册模态框
  showRegisterModal() {
    const modal = document.getElementById("registerModal");
    modal.classList.add("show");
    document.body.style.overflow = "hidden";
  }

  // 隐藏注册模态框
  hideRegisterModal() {
    const modal = document.getElementById("registerModal");
    modal.classList.remove("show");
    document.body.style.overflow = "";
    document.getElementById("registerForm").reset();
    document.getElementById("registerMessage").classList.remove("show");
    // 重置密保问题列表为默认的一个
    this.resetSecurityQuestions();
  }

  // 添加密保问题
  addSecurityQuestion() {
    const container = document.getElementById("securityQuestionsContainer");
    const questionItems = container.querySelectorAll(".security-question-item");

    if (questionItems.length >= 5) {
      this.showRegisterMessage("最多只能设置5个密保问题", "error");
      return;
    }

    const newItem = document.createElement("div");
    newItem.className = "security-question-item";
    newItem.innerHTML = `
      <div class="security-question-row">
        <input
          type="text"
          class="security-question-input"
          placeholder="请自定义您的密保问题（例如：您出生在哪里？）"
          minlength="5"
          maxlength="100"
          required
        />
        <input
          type="text"
          class="security-answer-input"
          placeholder="请输入密保答案"
          minlength="2"
          required
        />
        <button
          type="button"
          class="btn-remove-question"
          onclick="loginSystem.removeSecurityQuestion(this)"
        >
          <i class="fas fa-times"></i>
        </button>
      </div>
    `;
    container.appendChild(newItem);

    // 显示所有删除按钮（除了第一个）
    this.updateRemoveButtons();
  }

  // 删除密保问题
  removeSecurityQuestion(button) {
    const item = button.closest(".security-question-item");
    const container = document.getElementById("securityQuestionsContainer");
    const questionItems = container.querySelectorAll(".security-question-item");

    if (questionItems.length <= 1) {
      this.showRegisterMessage("至少需要保留一个密保问题", "error");
      return;
    }

    item.remove();
    this.updateRemoveButtons();
  }

  // 更新删除按钮显示状态
  updateRemoveButtons() {
    const container = document.getElementById("securityQuestionsContainer");
    const questionItems = container.querySelectorAll(".security-question-item");
    const removeButtons = container.querySelectorAll(".btn-remove-question");

    removeButtons.forEach((btn, index) => {
      // 如果只有一个问题，隐藏删除按钮；否则显示
      if (questionItems.length <= 1) {
        btn.style.display = "none";
      } else {
        btn.style.display = "flex";
      }
    });
  }

  // 重置密保问题列表
  resetSecurityQuestions() {
    const container = document.getElementById("securityQuestionsContainer");
    container.innerHTML = `
      <div class="security-question-item">
        <div class="security-question-row">
          <input
            type="text"
            class="security-question-input"
            placeholder="请自定义您的密保问题（例如：您出生在哪里？）"
            minlength="5"
            maxlength="100"
            required
          />
          <input
            type="text"
            class="security-answer-input"
            placeholder="请输入密保答案"
            minlength="2"
            required
          />
          <button
            type="button"
            class="btn-remove-question"
            onclick="loginSystem.removeSecurityQuestion(this)"
            style="display: none;"
          >
            <i class="fas fa-times"></i>
          </button>
        </div>
      </div>
    `;
  }

  // 设置当前用户
  setCurrentUser(user, rememberMe) {
    const userData = {
      id: user.id,
      username: user.username,
      email: user.email,
      access_token: user.access_token || user.token || null
    };

    sessionStorage.setItem("currentUser", JSON.stringify(userData));

    if (rememberMe) {
      localStorage.setItem("rememberedUser", JSON.stringify(userData));
    } else {
      localStorage.removeItem("rememberedUser");
    }
  }

  // 检查记住的用户
  checkRememberedUser() {
    const remembered = localStorage.getItem("rememberedUser");
    if (remembered) {
      try {
        const userData = JSON.parse(remembered);
        document.getElementById("username").value = userData.username;
        document.getElementById("rememberMe").checked = true;
      } catch (error) {
        console.error("Error loading remembered user:", error);
      }
    }
  }

  // 显示消息
  showMessage(message, type = "info") {
    const messageEl = document.getElementById("loginMessage");
    messageEl.textContent = message;
    messageEl.className = `login-message ${type} show`;

    setTimeout(() => {
      messageEl.classList.remove("show");
    }, 3000);
  }

  // 显示注册消息
  showRegisterMessage(message, type = "info") {
    const messageEl = document.getElementById("registerMessage");
    messageEl.textContent = message;
    messageEl.className = `register-message ${type} show`;

    setTimeout(() => {
      messageEl.classList.remove("show");
    }, 3000);
  }

  // 验证邮箱格式
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // 从本地存储加载用户
  async loadUsers() {
    return await dataManager.getUsers();
  }

  // 显示忘记密码模态框
  showForgotPasswordModal() {
    const modal = document.getElementById("forgotPasswordModal");
    modal.classList.add("show");
    document.body.style.overflow = "hidden";
    // 重置表单
    document.getElementById("forgotPasswordForm").reset();
    document.getElementById("forgotSecurityQuestionSelect").innerHTML =
      '<option value="">请先输入邮箱</option>';
    document.getElementById("selectedQuestionDisplay").style.display = "none";
    document.getElementById("forgotSecurityQuestion").value = "";
    document.getElementById("newPasswordGroup").style.display = "none";
    document.getElementById("confirmNewPasswordGroup").style.display = "none";
    document.getElementById("forgotPasswordBtn").innerHTML =
      '<i class="fas fa-check"></i> 验证密保答案';
    document.getElementById("forgotPasswordMessage").classList.remove("show");
    this.currentSelectedQuestionIndex = null;
    this.currentUserQuestions = null;
  }

  // 隐藏忘记密码模态框
  hideForgotPasswordModal() {
    const modal = document.getElementById("forgotPasswordModal");
    modal.classList.remove("show");
    document.body.style.overflow = "";
    document.getElementById("forgotPasswordForm").reset();
    document.getElementById("forgotPasswordMessage").classList.remove("show");
  }

  // 根据邮箱加载密保问题
  async loadSecurityQuestion() {
    const email = document.getElementById("forgotEmail").value.trim();
    const select = document.getElementById("forgotSecurityQuestionSelect");
    const display = document.getElementById("selectedQuestionDisplay");
    const questionInput = document.getElementById("forgotSecurityQuestion");

    if (!email) {
      select.innerHTML = '<option value="">请先输入邮箱</option>';
      display.style.display = "none";
      questionInput.value = "";
      return;
    }

    // 如果使用服务器模式，需要通过API获取密保问题
    // 注意：为了安全，服务器不直接返回密保问题，需要用户先选择
    // 这里我们暂时使用本地模式，或者需要修改后端API
    if (this.useServerMode) {
      // 服务器模式下，需要先验证邮箱是否存在
      // 这里简化处理，直接显示输入框让用户选择问题索引
      select.innerHTML = '<option value="">请输入邮箱后选择问题</option>';
      display.style.display = "none";
      questionInput.value = "";
      // 注意：实际应用中，服务器应该返回密保问题列表（不包含答案）
      // 这里为了简化，我们假设用户知道自己的密保问题
      return;
    }

    const user = this.users.find((u) => u.email === email);

    // 兼容旧数据格式（单个密保问题）
    if (user) {
      let questions = [];
      if (user.securityQuestions && Array.isArray(user.securityQuestions)) {
        questions = user.securityQuestions;
      } else if (user.securityQuestion) {
        // 旧格式，转换为新格式
        questions = [
          {
            question: user.securityQuestion,
            answer: user.securityAnswer || "",
          },
        ];
      }

      if (questions.length > 0) {
        select.innerHTML = '<option value="">请选择要使用的密保问题</option>';
        questions.forEach((sq, index) => {
          const option = document.createElement("option");
          option.value = index;
          option.textContent = sq.question;
          select.appendChild(option);
        });

        // 监听选择变化
        select.onchange = () => {
          const selectedIndex = parseInt(select.value);
          if (!isNaN(selectedIndex) && questions[selectedIndex]) {
            questionInput.value = questions[selectedIndex].question;
            display.style.display = "block";
            this.currentSelectedQuestionIndex = selectedIndex;
            this.currentUserQuestions = questions;
          } else {
            display.style.display = "none";
            questionInput.value = "";
          }
        };
      } else {
        select.innerHTML = '<option value="">该账户未设置密保问题</option>';
        display.style.display = "none";
        questionInput.value = "";
        if (this.isValidEmail(email)) {
          this.showForgotPasswordMessage(
            "该邮箱未注册或未设置密保问题",
            "error"
          );
        }
      }
    } else {
      select.innerHTML = '<option value="">该邮箱未注册</option>';
      display.style.display = "none";
      questionInput.value = "";
      if (this.isValidEmail(email)) {
        this.showForgotPasswordMessage("该邮箱未注册", "error");
      }
    }
  }

  // 处理忘记密码
  async handleForgotPassword(e) {
    e.preventDefault();

    const email = document.getElementById("forgotEmail").value.trim();
    const securityAnswer = document
      .getElementById("forgotSecurityAnswer")
      .value.trim()
      .toLowerCase();
    const newPassword = document.getElementById("newPassword").value;
    const confirmNewPassword =
      document.getElementById("confirmNewPassword").value;

    // 验证邮箱
    if (!this.isValidEmail(email)) {
      this.showForgotPasswordMessage("请输入有效的邮箱地址", "error");
      return;
    }

    // 查找用户
    const user = this.users.find((u) => u.email === email);

    if (!user) {
      this.showForgotPasswordMessage("该邮箱未注册", "error");
      return;
    }

    // 获取密保问题（兼容旧格式）
    let questions = [];
    if (user.securityQuestions && Array.isArray(user.securityQuestions)) {
      questions = user.securityQuestions;
    } else if (user.securityQuestion) {
      questions = [
        {
          question: user.securityQuestion,
          answer: user.securityAnswer || "",
        },
      ];
    }

    if (questions.length === 0) {
      this.showForgotPasswordMessage("该账户未设置密保问题", "error");
      return;
    }

    // 检查是否已经验证过密保答案
    const isVerified =
      document.getElementById("newPasswordGroup").style.display !== "none";

    if (!isVerified) {
      // 第一步：验证密保答案
      if (
        this.currentSelectedQuestionIndex === null ||
        this.currentSelectedQuestionIndex === undefined
      ) {
        this.showForgotPasswordMessage("请先选择要使用的密保问题", "error");
        return;
      }

      if (!securityAnswer) {
        this.showForgotPasswordMessage("请输入密保答案", "error");
        return;
      }

      const selectedQuestion = questions[this.currentSelectedQuestionIndex];
      if (!selectedQuestion) {
        this.showForgotPasswordMessage("请选择有效的密保问题", "error");
        return;
      }

      if (selectedQuestion.answer.toLowerCase() !== securityAnswer) {
        this.showForgotPasswordMessage("密保答案错误", "error");
        document.getElementById("forgotSecurityAnswer").value = "";
        return;
      }

      // 验证成功，显示新密码输入框
      this.showForgotPasswordMessage("密保答案正确，请设置新密码", "success");
      document.getElementById("newPasswordGroup").style.display = "block";
      document.getElementById("confirmNewPasswordGroup").style.display =
        "block";
      document.getElementById("forgotPasswordBtn").innerHTML =
        '<i class="fas fa-save"></i> 重置密码';
      document.getElementById("newPassword").required = true;
      document.getElementById("confirmNewPassword").required = true;
      document.getElementById("newPassword").focus();
    } else {
      // 第二步：重置密码
      if (!newPassword || newPassword.length < 6) {
        this.showForgotPasswordMessage("密码长度至少为6个字符", "error");
        return;
      }

      if (newPassword !== confirmNewPassword) {
        this.showForgotPasswordMessage("两次输入的密码不一致", "error");
        return;
      }

      // 更新密码
      user.password = newPassword;
      this.saveUsers();

      this.showForgotPasswordMessage(
        "密码重置成功！请使用新密码登录",
        "success"
      );

      // 延迟关闭模态框并填充登录表单
      setTimeout(() => {
        this.hideForgotPasswordModal();
        document.getElementById("username").value = user.username;
        document.getElementById("password").focus();
      }, 2000);
    }
  }

  // 显示忘记密码消息
  showForgotPasswordMessage(message, type = "info") {
    const messageEl = document.getElementById("forgotPasswordMessage");
    messageEl.textContent = message;
    messageEl.className = `forgot-password-message ${type} show`;

    setTimeout(() => {
      messageEl.classList.remove("show");
    }, 3000);
  }

  // 保存用户到本地存储
  async saveUsers() {
    await dataManager.saveUsers(this.users);
  }
}

// 初始化登录系统
const loginSystem = new LoginSystem();
