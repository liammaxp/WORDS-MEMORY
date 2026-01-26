// 单词背诵系统 - 主要JavaScript文件
class WordMemorySystem {
  constructor() {
    this.words = [];
    this.currentWordIndex = 0;
    this.filteredWords = [];
    this.currentStudyMode = null;
    this.quizScore = { correct: 0, total: 0 };
    this.typingScore = { correct: 0, total: 0 };
    this.currentUser = null;
    this.editingWordId = null; // 正在编辑的单词ID

    this.checkAuth();
    this.init();
  }

  // 检查用户认证
  checkAuth() {
    const currentUser = sessionStorage.getItem("currentUser");
    if (!currentUser) {
      // 未登录，重定向到登录页面
      window.location.href = "login.html";
      return;
    }
    try {
      this.currentUser = JSON.parse(currentUser);
    } catch (error) {
      console.error("Error parsing user data:", error);
      window.location.href = "login.html";
    }
  }

  async init() {
    await this.loadWords();
    this.bindEvents();
    this.updateWordList();
    this.updateLanguageFilter();
    this.displayUserInfo();
    this.showMessage(
      `欢迎回来，${this.currentUser?.username || "用户"}！`,
      "info"
    );
  }

  // 显示用户信息
  displayUserInfo() {
    if (this.currentUser) {
      const userDisplayName = document.getElementById("userDisplayName");
      if (userDisplayName) {
        userDisplayName.textContent = this.currentUser.username;
      }
    }
  }

  // 绑定事件监听器
  bindEvents() {
    // 退出登录
    document.getElementById("logoutBtn").addEventListener("click", () => {
      if (confirm("确定要退出登录吗？")) {
        sessionStorage.removeItem("currentUser");
        window.location.href = "login.html";
      }
    });

    // 表单提交
    document.getElementById("wordForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.addWord();
    });

    // 清空表单
    document.getElementById("clearForm").addEventListener("click", () => {
      this.clearForm();
    });

    // 搜索功能
    document.getElementById("searchInput").addEventListener("input", (e) => {
      this.filterWords();
    });

    // 过滤器
    document.getElementById("languageFilter").addEventListener("change", () => {
      this.filterWords();
    });

    document
      .getElementById("difficultyFilter")
      .addEventListener("change", () => {
        this.filterWords();
      });

    // 导入导出
    document.getElementById("importBtn").addEventListener("click", () => {
      document.getElementById("fileInput").click();
    });

    document.getElementById("fileInput").addEventListener("change", (e) => {
      this.importData(e.target.files[0]);
    });

    // 格式转换器按钮
    document.getElementById("converterBtn").addEventListener("click", () => {
      this.showConverterModal();
    });

    // 关闭转换器模态框
    document
      .getElementById("closeConverterModal")
      .addEventListener("click", () => {
        this.hideConverterModal();
      });

    // 点击模态框外部关闭
    document.getElementById("converterModal").addEventListener("click", (e) => {
      if (e.target.id === "converterModal") {
        this.hideConverterModal();
      }
    });

    // 学习模式
    document.getElementById("flashcardBtn").addEventListener("click", () => {
      this.startFlashcardMode();
    });

    document.getElementById("quizBtn").addEventListener("click", () => {
      this.startQuizMode();
    });

    document.getElementById("typingBtn").addEventListener("click", () => {
      this.startTypingMode();
    });

    // 闪卡控制
    document.getElementById("flipCard").addEventListener("click", () => {
      this.flipCard();
    });

    document.getElementById("nextCard").addEventListener("click", () => {
      this.nextCard();
    });

    document.getElementById("closeFlashcard").addEventListener("click", () => {
      this.closeStudyMode();
    });

    // 测试控制
    document.getElementById("nextQuiz").addEventListener("click", () => {
      this.nextQuiz();
    });

    document.getElementById("closeQuiz").addEventListener("click", () => {
      this.closeStudyMode();
    });

    // 打字练习控制
    document.getElementById("checkTyping").addEventListener("click", () => {
      this.checkTyping();
    });

    document.getElementById("nextTyping").addEventListener("click", () => {
      this.nextTyping();
    });

    document.getElementById("closeTyping").addEventListener("click", () => {
      this.closeStudyMode();
    });

    // 打字输入框回车事件
    document.getElementById("typingInput").addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        this.checkTyping();
      }
    });
  }

  // 添加或更新单词
  async addWord() {
    const word = document.getElementById("word").value.trim();
    const translation = document.getElementById("translation").value.trim();
    const language = document.getElementById("language").value;
    const difficulty = document.getElementById("difficulty").value;
    const example = document.getElementById("example").value.trim();
    const notes = document.getElementById("notes").value.trim();

    if (!word || !translation) {
      this.showMessage("请填写单词和翻译！", "error");
      return;
    }

    if (!this.currentUser || !this.currentUser.id) {
      this.showMessage("用户信息错误，请重新登录！", "error");
      return;
    }

    // 如果是编辑模式
    if (this.editingWordId) {
      const wordIndex = this.words.findIndex(w => w.id === this.editingWordId);
      if (wordIndex !== -1) {
        // 检查是否与其他单词重复（排除当前编辑的单词）
        const duplicateWord = this.words.find(
          (w) =>
            w.id !== this.editingWordId &&
            w.word.toLowerCase() === word.toLowerCase() && 
            w.language === language &&
            w.userId === this.currentUser.id
        );

        if (duplicateWord) {
          this.showMessage("该单词已存在！", "error");
          return;
        }

        // 更新现有单词
        this.words[wordIndex] = {
          ...this.words[wordIndex],
          word,
          translation,
          language,
          difficulty,
          example,
          notes,
        };

        await this.saveWords();
        this.updateWordList();
        this.clearForm();
        this.editingWordId = null;
        this.showMessage("单词更新成功！", "success");
        return;
      }
    }

    // 添加新单词模式
    // 检查是否已存在相同单词（仅检查当前用户的单词）
    const existingWord = this.words.find(
      (w) =>
        w.word.toLowerCase() === word.toLowerCase() && 
        w.language === language &&
        w.userId === this.currentUser.id
    );

    if (existingWord) {
      this.showMessage("该单词已存在！", "error");
      return;
    }

    const newWord = {
      id: Date.now(),
      word,
      translation,
      language,
      difficulty,
      example,
      notes,
      userId: this.currentUser.id, // 关联到当前用户
      createdAt: new Date().toISOString(),
      studyCount: 0,
      correctCount: 0,
    };

    this.words.push(newWord);
    await this.saveWords();
    this.updateWordList();
    this.clearForm();
    this.showMessage("单词添加成功！", "success");
  }

  // 清空表单
  clearForm() {
    document.getElementById("wordForm").reset();
    this.editingWordId = null;
    
    // 恢复表单标题和按钮文本
    const formTitle = document.querySelector(".word-form-section h3");
    if (formTitle) {
      formTitle.innerHTML = '<i class="fas fa-plus"></i> 添加新单词';
    }
    const submitBtn = document.querySelector("#wordForm button[type='submit']");
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fas fa-save"></i> 保存单词';
    }
  }

  // 编辑单词
  editWord(wordId) {
    const word = this.words.find((w) => w.id === wordId);
    if (!word) {
      this.showMessage("单词不存在！", "error");
      return;
    }

    // 确保只能编辑当前用户的单词
    if (word.userId !== this.currentUser.id) {
      this.showMessage("无权编辑此单词！", "error");
      return;
    }

    this.editingWordId = wordId;
    document.getElementById("word").value = word.word;
    document.getElementById("translation").value = word.translation;
    document.getElementById("language").value = word.language;
    document.getElementById("difficulty").value = word.difficulty;
    document.getElementById("example").value = word.example || "";
    document.getElementById("notes").value = word.notes || "";

    // 更新表单标题和按钮文本
    const formTitle = document.querySelector(".word-form-section h3");
    if (formTitle) {
      formTitle.innerHTML = '<i class="fas fa-edit"></i> 编辑单词';
    }
    const submitBtn = document.querySelector("#wordForm button[type='submit']");
    if (submitBtn) {
      submitBtn.innerHTML = '<i class="fas fa-save"></i> 更新单词';
    }

    // 滚动到表单
    document.querySelector(".word-form-section").scrollIntoView({
      behavior: "smooth",
    });
  }

  // 删除单词
  async deleteWord(wordId) {
    const word = this.words.find((w) => w.id === wordId);
    if (!word) {
      this.showMessage("单词不存在！", "error");
      return;
    }

    // 确保只能删除当前用户的单词
    if (word.userId !== this.currentUser.id) {
      this.showMessage("无权删除此单词！", "error");
      return;
    }

    if (confirm("确定要删除这个单词吗？")) {
      this.words = this.words.filter((w) => w.id !== wordId);
      await this.saveWords();
      this.updateWordList();
      this.showMessage("单词删除成功！", "success");
    }
  }

  // 过滤单词
  filterWords() {
    const searchTerm = document
      .getElementById("searchInput")
      .value.toLowerCase();
    const languageFilter = document.getElementById("languageFilter").value;
    const difficultyFilter = document.getElementById("difficultyFilter").value;

    this.filteredWords = this.words.filter((word) => {
      const matchesSearch =
        word.word.toLowerCase().includes(searchTerm) ||
        word.translation.toLowerCase().includes(searchTerm) ||
        (word.example && word.example.toLowerCase().includes(searchTerm));
      const matchesLanguage =
        !languageFilter || word.language === languageFilter;
      const matchesDifficulty =
        !difficultyFilter || word.difficulty === difficultyFilter;

      return matchesSearch && matchesLanguage && matchesDifficulty;
    });

    this.updateWordList();
  }

  // 更新单词列表显示
  updateWordList() {
    const wordList = document.getElementById("wordList");
    const wordCount = document.getElementById("wordCount");

    wordCount.textContent = `${this.filteredWords.length} 个单词`;

    if (this.filteredWords.length === 0) {
      wordList.innerHTML =
        '<p style="text-align: center; color: #a0aec0; padding: 20px;">暂无单词</p>';
      return;
    }

    wordList.innerHTML = this.filteredWords
      .map(
        (word) => `
            <div class="word-item" data-id="${word.id}">
                <h4>${word.word}</h4>
                <p><strong>翻译:</strong> ${word.translation}</p>
                <p><strong>语言:</strong> ${word.language}</p>
                <p><strong>难度:</strong> ${this.getDifficultyText(
                  word.difficulty
                )}</p>
                ${
                  word.example
                    ? `<p><strong>例句:</strong> ${word.example}</p>`
                    : ""
                }
                <div class="word-actions">
                    <button onclick="wordSystem.editWord(${
                      word.id
                    })" class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;">
                        <i class="fas fa-edit"></i> 编辑
                    </button>
                    <button onclick="wordSystem.deleteWord(${
                      word.id
                    })" class="btn btn-danger" style="padding: 4px 8px; font-size: 12px;">
                        <i class="fas fa-trash"></i> 删除
                    </button>
                </div>
            </div>
        `
      )
      .join("");
  }

  // 更新语言过滤器选项
  updateLanguageFilter() {
    const languageFilter = document.getElementById("languageFilter");
    const languages = [...new Set(this.words.map((w) => w.language))].sort();

    languageFilter.innerHTML =
      '<option value="">所有语言</option>' +
      languages
        .map((lang) => `<option value="${lang}">${lang}</option>`)
        .join("");
  }

  // 获取难度文本
  getDifficultyText(difficulty) {
    const difficultyMap = {
      easy: "简单",
      medium: "中等",
      hard: "困难",
    };
    return difficultyMap[difficulty] || difficulty;
  }

  // 导入数据
  async importData(file) {
    if (!file) return;

    // 如果是完整的数据文件（包含 words 和 users）
    if (
      file.name.includes("word_memory_data") ||
      file.name.includes("data.json")
    ) {
      try {
        await dataManager.importAllData(file);
        await this.loadWords();
        this.updateWordList();
        this.updateLanguageFilter();
        this.showMessage("数据导入成功！", "success");
        return;
      } catch (error) {
        this.showMessage("数据文件导入失败！", "error");
        console.error("Import error:", error);
        return;
      }
    }

    // 原有的单词导入逻辑
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target.result;
        let importedWords = [];

        if (file.name.endsWith(".json")) {
          const data = JSON.parse(content);
          // 检查是否是完整数据文件
          if (data.words && Array.isArray(data.words)) {
            importedWords = data.words;
          } else if (Array.isArray(data)) {
            importedWords = data;
          } else {
            this.showMessage("文件格式不正确！", "error");
            return;
          }
        } else if (file.name.endsWith(".csv")) {
          importedWords = this.parseCSV(content);
        } else if (file.name.endsWith(".txt")) {
          importedWords = this.parseTXT(content);
        }

        if (Array.isArray(importedWords)) {
          if (!this.currentUser || !this.currentUser.id) {
            this.showMessage("用户信息错误，请重新登录！", "error");
            return;
          }

          // 为导入的单词添加ID、时间戳和用户ID
          importedWords = importedWords.map((word) => ({
            ...word,
            id: Date.now() + Math.random(),
            userId: this.currentUser.id, // 关联到当前用户
            createdAt: new Date().toISOString(),
            studyCount: word.studyCount || 0,
            correctCount: word.correctCount || 0,
          }));

          // 检查重复（基于word + language + userId）
          const existingWords = this.words.map(w => 
            `${w.word.toLowerCase()}_${w.language}_${w.userId}`
          );
          const newWords = importedWords.filter(word => {
            const key = `${word.word.toLowerCase()}_${word.language}_${word.userId}`;
            return !existingWords.includes(key);
          });

          if (newWords.length === 0) {
            this.showMessage("所有单词都已存在，没有新单词被导入！", "info");
            return;
          }

          this.words.push(...newWords);
          await this.saveWords();
          this.updateWordList();
          this.updateLanguageFilter();
          this.showMessage(
            `成功导入 ${importedWords.length} 个单词！`,
            "success"
          );
        } else {
          this.showMessage("文件格式不正确！", "error");
        }
      } catch (error) {
        this.showMessage("文件解析失败！", "error");
        console.error("Import error:", error);
      }
    };

    reader.readAsText(file);
  }

  // 解析CSV文件
  parseCSV(content) {
    const lines = content.split("\n");
    const words = [];
    const headers = [
      "word",
      "translation",
      "language",
      "difficulty",
      "example",
      "notes",
    ];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const values = line.split(",").map((v) => v.trim().replace(/"/g, ""));
      if (values.length >= 2) {
        const word = {};
        headers.forEach((header, index) => {
          word[header] = values[index] || "";
        });
        words.push(word);
      }
    }

    return words;
  }

  // 解析TXT文件（每行格式：单词|翻译|语言|难度）
  parseTXT(content) {
    const lines = content.split("\n");
    const words = [];

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine) continue;

      const parts = trimmedLine.split("|");
      if (parts.length >= 2) {
        words.push({
          word: parts[0].trim(),
          translation: parts[1].trim(),
          language: parts[2] ? parts[2].trim() : "英语",
          difficulty: parts[3] ? parts[3].trim() : "medium",
          example: parts[4] ? parts[4].trim() : "",
          notes: parts[5] ? parts[5].trim() : "",
        });
      }
    }

    return words;
  }

  // 开始闪卡模式
  startFlashcardMode() {
    if (this.filteredWords.length === 0) {
      this.showMessage("请先添加一些单词！", "error");
      return;
    }

    this.currentStudyMode = "flashcard";
    this.currentWordIndex = 0;
    this.showStudyMode("flashcard");
    this.showCard();
  }

  // 开始测试模式
  startQuizMode() {
    if (this.filteredWords.length === 0) {
      this.showMessage("请先添加一些单词！", "error");
      return;
    }

    this.currentStudyMode = "quiz";
    this.currentWordIndex = 0;
    this.quizScore = { correct: 0, total: 0 };
    this.showStudyMode("quiz");
    this.showQuiz();
  }

  // 开始打字练习
  startTypingMode() {
    if (this.filteredWords.length === 0) {
      this.showMessage("请先添加一些单词！", "error");
      return;
    }

    this.currentStudyMode = "typing";
    this.currentWordIndex = 0;
    this.typingScore = { correct: 0, total: 0 };
    this.showStudyMode("typing");
    this.showTyping();
  }

  // 显示学习模式
  showStudyMode(mode) {
    // 隐藏所有学习区域
    document.getElementById("flashcardArea").style.display = "none";
    document.getElementById("quizArea").style.display = "none";
    document.getElementById("typingArea").style.display = "none";

    // 显示选中的学习区域
    if (mode === "flashcard") {
      document.getElementById("flashcardArea").style.display = "block";
    } else if (mode === "quiz") {
      document.getElementById("quizArea").style.display = "block";
    } else if (mode === "typing") {
      document.getElementById("typingArea").style.display = "block";
    }
  }

  // 关闭学习模式
  closeStudyMode() {
    document.getElementById("flashcardArea").style.display = "none";
    document.getElementById("quizArea").style.display = "none";
    document.getElementById("typingArea").style.display = "none";
    this.currentStudyMode = null;
  }

  // 显示闪卡
  showCard() {
    const word = this.filteredWords[this.currentWordIndex];
    if (!word) return;

    document.getElementById("cardWord").textContent = word.word;
    document.getElementById("cardLanguage").textContent = word.language;
    document.getElementById("cardTranslation").textContent = word.translation;
    document.getElementById("cardExample").textContent =
      word.example || "暂无例句";
    document.getElementById("cardNotes").textContent = word.notes || "暂无备注";

    // 重置卡片状态
    document.querySelector(".card-front").style.display = "block";
    document.querySelector(".card-back").style.display = "none";
  }

  // 翻转卡片
  flipCard() {
    const front = document.querySelector(".card-front");
    const back = document.querySelector(".card-back");

    if (front.style.display !== "none") {
      front.style.display = "none";
      back.style.display = "block";
    } else {
      front.style.display = "block";
      back.style.display = "none";
    }
  }

  // 下一张卡片
  nextCard() {
    this.currentWordIndex =
      (this.currentWordIndex + 1) % this.filteredWords.length;
    this.showCard();
  }

  // 显示测试题
  showQuiz() {
    const word = this.filteredWords[this.currentWordIndex];
    if (!word) return;

    // 随机选择显示单词还是翻译
    const showWord = Math.random() < 0.5;

    if (showWord) {
      document.getElementById(
        "quizQuestion"
      ).textContent = `"${word.word}" 的翻译是什么？`;
      this.generateQuizOptions(word.translation, "translation");
    } else {
      document.getElementById(
        "quizQuestion"
      ).textContent = `"${word.translation}" 对应的单词是什么？`;
      this.generateQuizOptions(word.word, "word");
    }

    this.updateQuizScore();
  }

  // 生成测试选项
  generateQuizOptions(correctAnswer, type) {
    const options = [correctAnswer];

    // 添加3个错误选项
    while (options.length < 4) {
      const randomWord =
        this.filteredWords[
          Math.floor(Math.random() * this.filteredWords.length)
        ];
      const option =
        type === "translation" ? randomWord.translation : randomWord.word;

      if (!options.includes(option)) {
        options.push(option);
      }
    }

    // 打乱选项顺序
    options.sort(() => Math.random() - 0.5);

    const optionsContainer = document.getElementById("quizOptions");
    optionsContainer.innerHTML = options
      .map(
        (option) => `
            <div class="quiz-option" data-answer="${option}">${option}</div>
        `
      )
      .join("");

    // 添加点击事件
    optionsContainer.querySelectorAll(".quiz-option").forEach((option) => {
      option.addEventListener("click", () =>
        this.selectQuizOption(option, correctAnswer)
      );
    });
  }

  // 选择测试选项
  selectQuizOption(selectedOption, correctAnswer) {
    const options = document.querySelectorAll(".quiz-option");
    options.forEach((option) => {
      option.style.pointerEvents = "none";
      if (option.dataset.answer === correctAnswer) {
        option.classList.add("correct");
      } else if (option === selectedOption) {
        option.classList.add("incorrect");
      }
    });

    this.quizScore.total++;
    if (selectedOption.dataset.answer === correctAnswer) {
      this.quizScore.correct++;
      this.showMessage("回答正确！", "success");
    } else {
      this.showMessage("回答错误！", "error");
    }

    this.updateQuizScore();
  }

  // 下一题
  nextQuiz() {
    this.currentWordIndex =
      (this.currentWordIndex + 1) % this.filteredWords.length;
    this.showQuiz();
  }

  // 更新测试分数
  updateQuizScore() {
    document.getElementById(
      "quizScore"
    ).textContent = `得分: ${this.quizScore.correct}/${this.quizScore.total}`;
  }

  // 显示打字练习
  showTyping() {
    const word = this.filteredWords[this.currentWordIndex];
    if (!word) return;

    // 随机选择输入单词还是翻译
    const inputTranslation = Math.random() < 0.5;

    if (inputTranslation) {
      document.getElementById(
        "typingQuestion"
      ).textContent = `请输入 "${word.word}" 的翻译：`;
      this.currentTypingAnswer = word.translation;
    } else {
      document.getElementById(
        "typingQuestion"
      ).textContent = `请输入 "${word.translation}" 对应的单词：`;
      this.currentTypingAnswer = word.word;
    }

    document.getElementById("typingInput").value = "";
    document.getElementById("typingInput").focus();
    this.updateTypingScore();
  }

  // 检查打字答案
  checkTyping() {
    const userAnswer = document.getElementById("typingInput").value.trim();
    const correctAnswer = this.currentTypingAnswer;

    this.typingScore.total++;

    if (userAnswer.toLowerCase() === correctAnswer.toLowerCase()) {
      this.typingScore.correct++;
      this.showMessage("回答正确！", "success");
      document.getElementById("typingInput").style.borderColor = "#48bb78";
    } else {
      this.showMessage(`回答错误！正确答案是：${correctAnswer}`, "error");
      document.getElementById("typingInput").style.borderColor = "#f56565";
    }

    this.updateTypingScore();
  }

  // 下一个打字练习
  nextTyping() {
    this.currentWordIndex =
      (this.currentWordIndex + 1) % this.filteredWords.length;
    document.getElementById("typingInput").style.borderColor = "#e2e8f0";
    this.showTyping();
  }

  // 更新打字分数
  updateTypingScore() {
    document.getElementById(
      "typingScore"
    ).textContent = `得分: ${this.typingScore.correct}/${this.typingScore.total}`;
  }

  // 保存单词到本地存储
  async saveWords() {
    await dataManager.saveWords(this.words);
  }

  // 从本地存储加载单词（只加载当前用户的单词）
  async loadWords() {
    if (!this.currentUser || !this.currentUser.id) {
      console.warn("No current user, cannot load words");
      this.words = [];
      this.filteredWords = [];
      return;
    }

    this.words = await dataManager.getWords(this.currentUser.id);
    // 确保所有单词都关联到当前用户（过滤掉其他用户的单词）
    this.words = this.words.filter(word => 
      !word.userId || word.userId === this.currentUser.id
    );
    this.filteredWords = [...this.words];
  }

  // 显示消息
  showMessage(message, type = "info") {
    const messageEl = document.getElementById("message");
    messageEl.textContent = message;
    messageEl.className = `message ${type}`;
    messageEl.classList.add("show");

    setTimeout(() => {
      messageEl.classList.remove("show");
    }, 3000);
  }

  // 显示格式转换器模态框
  showConverterModal() {
    document.getElementById("converterModal").style.display = "block";
    document.body.style.overflow = "hidden";
    if (this.excelConverter) {
      this.excelConverter.resetConverter();
    } else {
      this.initExcelConverter();
    }
  }

  // 隐藏格式转换器模态框
  hideConverterModal() {
    document.getElementById("converterModal").style.display = "none";
    document.body.style.overflow = "";
  }

  // 初始化Excel转换器
  initExcelConverter() {
    if (typeof ExcelConverter === "undefined") {
      // 如果ExcelConverter类不存在，创建它
      this.createExcelConverterClass();
    }
    this.excelConverter = new ExcelConverter();
  }

  // 创建Excel转换器类（从converter-script.js提取）
  createExcelConverterClass() {
    // 这里将converter-script.js的内容整合进来
    // 为了简化，我们直接使用全局的ExcelConverter类
    // 如果xlsx库已加载，ExcelConverter应该可用
  }
}

// Excel转换器类（整合到主系统）
class ExcelConverter {
  constructor() {
    this.workbook = null;
    this.worksheet = null;
    this.headers = [];
    this.data = [];
    this.convertedData = [];
    this.init();
  }

  init() {
    this.bindEvents();
  }

  bindEvents() {
    const fileInput = document.getElementById("converterFileInput");
    const uploadArea = document.getElementById("converterUploadArea");

    fileInput.addEventListener("change", (e) => {
      this.handleFile(e.target.files[0]);
    });

    uploadArea.addEventListener("dragover", (e) => {
      e.preventDefault();
      uploadArea.classList.add("dragover");
    });

    uploadArea.addEventListener("dragleave", () => {
      uploadArea.classList.remove("dragover");
    });

    uploadArea.addEventListener("drop", (e) => {
      e.preventDefault();
      uploadArea.classList.remove("dragover");
      const file = e.dataTransfer.files[0];
      if (file) {
        this.handleFile(file);
      }
    });

    document
      .getElementById("converterLanguageColumn")
      .addEventListener("change", (e) => {
        const defaultInput = document.getElementById(
          "converterDefaultLanguage"
        );
        defaultInput.style.display =
          e.target.value === "default" ? "block" : "none";
      });

    document
      .getElementById("converterDifficultyColumn")
      .addEventListener("change", (e) => {
        const defaultSelect = document.getElementById(
          "converterDefaultDifficulty"
        );
        defaultSelect.style.display =
          e.target.value === "default" ? "block" : "none";
      });

    document
      .getElementById("converterConvertBtn")
      .addEventListener("click", () => {
        this.convertData();
      });

    document
      .getElementById("converterResetBtn")
      .addEventListener("click", () => {
        this.resetConverter();
      });

    document
      .getElementById("converterDownloadBtn")
      .addEventListener("click", () => {
        this.downloadFile();
      });

    document
      .getElementById("converterCopyBtn")
      .addEventListener("click", () => {
        this.copyToClipboard();
      });

    document
      .getElementById("converterImportBtn")
      .addEventListener("click", () => {
        this.importToSystem();
      });

    document
      .getElementById("converterNewConvertBtn")
      .addEventListener("click", () => {
        this.resetConverter();
      });
  }

  handleFile(file) {
    if (!file) return;

    const validTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "text/csv",
    ];

    if (
      !validTypes.includes(file.type) &&
      !file.name.match(/\.(xlsx|xls|csv)$/i)
    ) {
      wordSystem.showMessage(
        "请选择有效的Excel文件 (.xlsx, .xls, .csv)",
        "error"
      );
      return;
    }

    wordSystem.showMessage("正在解析文件...", "info");

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        this.parseFile(e.target.result, file.name);
      } catch (error) {
        wordSystem.showMessage("文件解析失败: " + error.message, "error");
        console.error("Parse error:", error);
      }
    };

    if (file.name.endsWith(".csv")) {
      reader.readAsText(file, "UTF-8");
    } else {
      reader.readAsArrayBuffer(file);
    }
  }

  parseFile(data, filename) {
    try {
      if (filename.endsWith(".csv")) {
        this.parseCSV(data);
      } else {
        this.parseExcel(data);
      }

      this.setupColumnMapping();
      this.showConfigSection();
      wordSystem.showMessage("文件解析成功！请配置列映射", "success");
    } catch (error) {
      wordSystem.showMessage("文件解析失败: " + error.message, "error");
      console.error("Parse error:", error);
    }
  }

  parseExcel(data) {
    this.workbook = XLSX.read(data, { type: "array" });
    const sheetName = this.workbook.SheetNames[0];
    this.worksheet = this.workbook.Sheets[sheetName];

    const jsonData = XLSX.utils.sheet_to_json(this.worksheet, { header: 1 });

    if (jsonData.length === 0) {
      throw new Error("Excel文件为空");
    }

    this.headers = jsonData[0] || [];
    this.data = jsonData.slice(1);

    this.data = this.data.filter((row) =>
      row.some((cell) => cell !== undefined && cell !== null && cell !== "")
    );
  }

  parseCSV(data) {
    const lines = data.split("\n");
    if (lines.length === 0) {
      throw new Error("CSV文件为空");
    }

    const delimiter = this.detectDelimiter(lines[0]);

    this.headers = this.parseCSVLine(lines[0], delimiter);
    this.data = lines
      .slice(1)
      .map((line) => this.parseCSVLine(line, delimiter))
      .filter((row) =>
        row.some((cell) => cell !== undefined && cell !== null && cell !== "")
      );
  }

  detectDelimiter(line) {
    const delimiters = [",", ";", "\t", "|"];
    let maxCount = 0;
    let detectedDelimiter = ",";

    for (const delimiter of delimiters) {
      const count = (line.match(new RegExp("\\" + delimiter, "g")) || [])
        .length;
      if (count > maxCount) {
        maxCount = count;
        detectedDelimiter = delimiter;
      }
    }

    return detectedDelimiter;
  }

  parseCSVLine(line, delimiter) {
    const result = [];
    let current = "";
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === delimiter && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }

    result.push(current.trim());
    return result;
  }

  setupColumnMapping() {
    const selects = [
      "converterWordColumn",
      "converterTranslationColumn",
      "converterLanguageColumn",
      "converterDifficultyColumn",
      "converterExampleColumn",
      "converterNotesColumn",
    ];

    selects.forEach((selectId) => {
      const select = document.getElementById(selectId);
      select.innerHTML = '<option value="">请选择列</option>';

      this.headers.forEach((header, index) => {
        const option = document.createElement("option");
        option.value = index;
        option.textContent = header || `列 ${index + 1}`;
        select.appendChild(option);
      });

      if (
        selectId === "converterLanguageColumn" ||
        selectId === "converterDifficultyColumn"
      ) {
        const defaultOption = document.createElement("option");
        defaultOption.value = "default";
        defaultOption.textContent = "使用默认值";
        select.appendChild(defaultOption);
      }

      if (
        selectId === "converterExampleColumn" ||
        selectId === "converterNotesColumn"
      ) {
        const noneOption = document.createElement("option");
        noneOption.value = "none";
        noneOption.textContent = "无";
        select.appendChild(noneOption);
      }
    });

    this.updatePreview();
  }

  updatePreview() {
    const headerRow = document.getElementById("converterPreviewHeader");
    const bodyRows = document.getElementById("converterPreviewBody");

    headerRow.innerHTML = "";
    bodyRows.innerHTML = "";

    const headerTr = document.createElement("tr");
    this.headers.forEach((header, index) => {
      const th = document.createElement("th");
      th.textContent = header || `列 ${index + 1}`;
      th.title = `列 ${index + 1}`;
      headerTr.appendChild(th);
    });
    headerRow.appendChild(headerTr);

    const previewData = this.data.slice(0, 5);
    previewData.forEach((row) => {
      const tr = document.createElement("tr");
      this.headers.forEach((_, index) => {
        const td = document.createElement("td");
        td.textContent = row[index] || "";
        tr.appendChild(td);
      });
      bodyRows.appendChild(tr);
    });
  }

  showConfigSection() {
    document.getElementById("converterConfigSection").style.display = "block";
    document.getElementById("converterResultSection").style.display = "none";
  }

  convertData() {
    const wordColumn = document.getElementById("converterWordColumn").value;
    const translationColumn = document.getElementById(
      "converterTranslationColumn"
    ).value;
    const languageColumn = document.getElementById(
      "converterLanguageColumn"
    ).value;
    const difficultyColumn = document.getElementById(
      "converterDifficultyColumn"
    ).value;
    const exampleColumn = document.getElementById(
      "converterExampleColumn"
    ).value;
    const notesColumn = document.getElementById("converterNotesColumn").value;

    if (wordColumn === "" || translationColumn === "") {
      wordSystem.showMessage("请选择单词列和翻译列！", "error");
      return;
    }

    const skipEmptyRows = document.getElementById(
      "converterSkipEmptyRows"
    ).checked;
    const trimWhitespace = document.getElementById(
      "converterTrimWhitespace"
    ).checked;
    const defaultLanguage =
      document.getElementById("converterDefaultLanguage").value || "英语";
    const defaultDifficulty =
      document.getElementById("converterDefaultDifficulty").value || "medium";

    this.convertedData = [];

    this.data.forEach((row) => {
      const word = row[wordColumn];
      const translation = row[translationColumn];

      if (skipEmptyRows && (!word || !translation)) {
        return;
      }

      if (!word || !translation) {
        return;
      }

      const convertedWord = {
        word: trimWhitespace ? word.toString().trim() : word.toString(),
        translation: trimWhitespace
          ? translation.toString().trim()
          : translation.toString(),
        language: this.getColumnValue(row, languageColumn, defaultLanguage),
        difficulty: this.getColumnValue(
          row,
          difficultyColumn,
          defaultDifficulty
        ),
        example: this.getColumnValue(row, exampleColumn, ""),
        notes: this.getColumnValue(row, notesColumn, ""),
        id: Date.now() + Math.random(),
        createdAt: new Date().toISOString(),
        studyCount: 0,
        correctCount: 0,
      };

      if (!convertedWord.example) delete convertedWord.example;
      if (!convertedWord.notes) delete convertedWord.notes;

      this.convertedData.push(convertedWord);
    });

    if (this.convertedData.length === 0) {
      wordSystem.showMessage("没有有效的数据可以转换！", "error");
      return;
    }

    this.showResult();
    wordSystem.showMessage(
      `成功转换 ${this.convertedData.length} 个单词！`,
      "success"
    );
  }

  getColumnValue(row, columnIndex, defaultValue) {
    if (columnIndex === "" || columnIndex === "none") {
      return defaultValue;
    }

    if (columnIndex === "default") {
      return defaultValue;
    }

    const value = row[columnIndex];
    return value ? value.toString().trim() : defaultValue;
  }

  showResult() {
    const outputFormat = document.getElementById("converterOutputFormat").value;
    let resultText = "";

    switch (outputFormat) {
      case "json":
        resultText = JSON.stringify(this.convertedData, null, 2);
        break;
      case "csv":
        resultText = this.convertToCSV();
        break;
      case "txt":
        resultText = this.convertToTXT();
        break;
    }

    document.getElementById("converterConvertedCount").textContent =
      this.convertedData.length;
    document.getElementById("converterFileSize").textContent =
      this.formatFileSize(new Blob([resultText]).size);
    document.getElementById("converterResultPreview").textContent =
      resultText.substring(0, 1000) + (resultText.length > 1000 ? "..." : "");

    document.getElementById("converterResultSection").style.display = "block";
    document.getElementById("converterConfigSection").style.display = "none";
  }

  convertToCSV() {
    const headers = [
      "word",
      "translation",
      "language",
      "difficulty",
      "example",
      "notes",
    ];
    const csvRows = [headers.join(",")];

    this.convertedData.forEach((word) => {
      const row = headers.map((header) => {
        const value = word[header] || "";
        return `"${value.toString().replace(/"/g, '""')}"`;
      });
      csvRows.push(row.join(","));
    });

    return csvRows.join("\n");
  }

  convertToTXT() {
    return this.convertedData
      .map((word) => {
        return [
          word.word,
          word.translation,
          word.language,
          word.difficulty,
          word.example || "",
          word.notes || "",
        ].join("|");
      })
      .join("\n");
  }

  downloadFile() {
    const outputFormat = document.getElementById("converterOutputFormat").value;
    let mimeType, extension;

    switch (outputFormat) {
      case "json":
        mimeType = "application/json";
        extension = "json";
        break;
      case "csv":
        mimeType = "text/csv";
        extension = "csv";
        break;
      case "txt":
        mimeType = "text/plain";
        extension = "txt";
        break;
    }

    let content = "";
    switch (outputFormat) {
      case "json":
        content = JSON.stringify(this.convertedData, null, 2);
        break;
      case "csv":
        content = this.convertToCSV();
        break;
      case "txt":
        content = this.convertToTXT();
        break;
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `converted_words_${
      new Date().toISOString().split("T")[0]
    }.${extension}`;
    link.click();

    URL.revokeObjectURL(url);
    wordSystem.showMessage("文件下载成功！", "success");
  }

  async copyToClipboard() {
    const outputFormat = document.getElementById("converterOutputFormat").value;
    let content = "";

    switch (outputFormat) {
      case "json":
        content = JSON.stringify(this.convertedData, null, 2);
        break;
      case "csv":
        content = this.convertToCSV();
        break;
      case "txt":
        content = this.convertToTXT();
        break;
    }

    try {
      await navigator.clipboard.writeText(content);
      wordSystem.showMessage("已复制到剪贴板！", "success");
    } catch (error) {
      const textArea = document.createElement("textarea");
      textArea.value = content;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      wordSystem.showMessage("已复制到剪贴板！", "success");
    }
  }

  async importToSystem() {
    if (this.convertedData.length === 0) {
      wordSystem.showMessage("没有可导入的数据！", "error");
      return;
    }

    wordSystem.words.push(...this.convertedData);
    await wordSystem.saveWords();
    wordSystem.updateWordList();
    wordSystem.updateLanguageFilter();
    wordSystem.showMessage(
      `成功导入 ${this.convertedData.length} 个单词！`,
      "success"
    );
    wordSystem.hideConverterModal();
  }

  resetConverter() {
    this.workbook = null;
    this.worksheet = null;
    this.headers = [];
    this.data = [];
    this.convertedData = [];

    document.getElementById("converterFileInput").value = "";
    document.getElementById("converterConfigSection").style.display = "none";
    document.getElementById("converterResultSection").style.display = "none";
    document.getElementById("converterPreviewHeader").innerHTML = "";
    document.getElementById("converterPreviewBody").innerHTML = "";
  }

  formatFileSize(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }
}

// 初始化系统（在文件末尾，确保所有类都已定义）
const wordSystem = new WordMemorySystem();
