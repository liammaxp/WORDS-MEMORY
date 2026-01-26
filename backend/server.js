/**
 * 多语言单词背诵系统 - Node.js Express后端服务器
 * 支持多用户、多设备数据同步
 */
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '30d'; // 30天有效期，支持多设备
const DATABASE_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'word_memory.db');

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 初始化数据库
function initDatabase() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(DATABASE_PATH, (err) => {
      if (err) {
        console.error('数据库连接错误:', err);
        reject(err);
        return;
      }
      console.log('数据库连接成功');
    });

    // 创建用户表
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        security_questions TEXT NOT NULL,
        created_at TEXT NOT NULL,
        last_login TEXT
      )
    `, (err) => {
      if (err) {
        console.error('创建用户表错误:', err);
        reject(err);
        return;
      }
    });

    // 创建单词表
    db.run(`
      CREATE TABLE IF NOT EXISTS words (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        word TEXT NOT NULL,
        translation TEXT NOT NULL,
        language TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        example TEXT,
        notes TEXT,
        study_count INTEGER DEFAULT 0,
        correct_count INTEGER DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users (id),
        UNIQUE(user_id, word, language)
      )
    `, (err) => {
      if (err) {
        console.error('创建单词表错误:', err);
        reject(err);
        return;
      }
    });

    // 创建索引
    db.run('CREATE INDEX IF NOT EXISTS idx_user_id ON words(user_id)');
    db.run('CREATE INDEX IF NOT EXISTS idx_user_language ON words(user_id, language)');

    db.close((err) => {
      if (err) {
        console.error('关闭数据库错误:', err);
        reject(err);
      } else {
        console.log('数据库初始化完成');
        resolve();
      }
    });
  });
}

// 获取数据库连接
function getDatabase() {
  return new sqlite3.Database(DATABASE_PATH);
}

// JWT认证中间件
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: '未提供访问令牌' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: '令牌无效或已过期' });
    }
    req.user = user;
    next();
  });
}

// 管理员权限中间件
function adminRequired(req, res, next) {
  const db = getDatabase();
  db.get('SELECT username FROM users WHERE id = ?', [req.user.userId], (err, row) => {
    db.close();
    if (err || !row || row.username !== 'admin') {
      return res.status(403).json({ error: '需要管理员权限' });
    }
    next();
  });
}

// ========== 用户认证API ==========

// 用户注册
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password, securityQuestions } = req.body;

    // 验证输入
    if (!username || username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: '用户名长度必须在3-20个字符之间' });
    }

    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: '请输入有效的邮箱地址' });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({ error: '密码长度至少为6个字符' });
    }

    if (!securityQuestions || securityQuestions.length === 0) {
      return res.status(400).json({ error: '请至少设置一个密保问题' });
    }

    const db = getDatabase();

    // 检查用户名是否已存在
    db.get('SELECT id FROM users WHERE username = ?', [username], (err, row) => {
      if (err) {
        db.close();
        return res.status(500).json({ error: '数据库错误' });
      }

      if (row) {
        db.close();
        return res.status(400).json({ error: '用户名已存在' });
      }

      // 检查邮箱是否已存在
      db.get('SELECT id FROM users WHERE email = ?', [email], (err, row) => {
        if (err) {
          db.close();
          return res.status(500).json({ error: '数据库错误' });
        }

        if (row) {
          db.close();
          return res.status(400).json({ error: '该邮箱已被注册' });
        }

        // 加密密码
        bcrypt.hash(password, 10, (err, hash) => {
          if (err) {
            db.close();
            return res.status(500).json({ error: '密码加密失败' });
          }

          const createdAt = new Date().toISOString();
          const securityQuestionsStr = JSON.stringify(securityQuestions);

          // 创建新用户
          db.run(
            'INSERT INTO users (username, email, password, security_questions, created_at) VALUES (?, ?, ?, ?, ?)',
            [username, email, hash, securityQuestionsStr, createdAt],
            function(err) {
              if (err) {
                db.close();
                return res.status(500).json({ error: '注册失败' });
              }

              const userId = this.lastID;

              // 生成JWT令牌
              const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

              db.close();

              res.status(201).json({
                message: '注册成功',
                access_token: token,
                user: {
                  id: userId,
                  username,
                  email
                }
              });
            }
          );
        });
      });
    });
  } catch (error) {
    res.status(500).json({ error: `注册失败: ${error.message}` });
  }
});

// 用户登录
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: '请输入用户名和密码' });
    }

    const db = getDatabase();

    db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
      if (err) {
        db.close();
        return res.status(500).json({ error: '数据库错误' });
      }

      if (!user) {
        db.close();
        return res.status(401).json({ error: '用户名或密码错误' });
      }

      // 验证密码
      bcrypt.compare(password, user.password, (err, isMatch) => {
        if (err || !isMatch) {
          db.close();
          return res.status(401).json({ error: '用户名或密码错误' });
        }

        // 更新最后登录时间
        db.run(
          'UPDATE users SET last_login = ? WHERE id = ?',
          [new Date().toISOString(), user.id],
          () => {}
        );

        // 生成JWT令牌
        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

        db.close();

        res.json({
          message: '登录成功',
          access_token: token,
          user: {
            id: user.id,
            username: user.username,
            email: user.email
          }
        });
      });
    });
  } catch (error) {
    res.status(500).json({ error: `登录失败: ${error.message}` });
  }
});

// 忘记密码
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email, securityAnswer, questionIndex, newPassword } = req.body;

    if (!email) {
      return res.status(400).json({ error: '请输入邮箱地址' });
    }

    const db = getDatabase();

    db.get('SELECT * FROM users WHERE email = ?', [email], (err, user) => {
      if (err) {
        db.close();
        return res.status(500).json({ error: '数据库错误' });
      }

      if (!user) {
        db.close();
        return res.status(404).json({ error: '该邮箱未注册' });
      }

      // 解析密保问题
      let securityQuestions;
      try {
        securityQuestions = JSON.parse(user.security_questions);
      } catch (e) {
        db.close();
        return res.status(500).json({ error: '密保问题数据格式错误' });
      }

      if (questionIndex === undefined || questionIndex < 0 || questionIndex >= securityQuestions.length) {
        db.close();
        return res.status(400).json({ error: '请选择有效的密保问题' });
      }

      const selectedQuestion = securityQuestions[questionIndex];

      // 验证密保答案
      if (selectedQuestion.answer.toLowerCase() !== securityAnswer.toLowerCase()) {
        db.close();
        return res.status(401).json({ error: '密保答案错误' });
      }

      // 如果提供了新密码，则更新密码
      if (newPassword) {
        if (newPassword.length < 6) {
          db.close();
          return res.status(400).json({ error: '密码长度至少为6个字符' });
        }

        bcrypt.hash(newPassword, 10, (err, hash) => {
          if (err) {
            db.close();
            return res.status(500).json({ error: '密码加密失败' });
          }

          db.run('UPDATE users SET password = ? WHERE id = ?', [hash, user.id], (err) => {
            db.close();
            if (err) {
              return res.status(500).json({ error: '密码重置失败' });
            }
            res.json({ message: '密码重置成功' });
          });
        });
      } else {
        // 只验证，不重置密码
        db.close();
        res.json({
          message: '密保答案正确',
          question: selectedQuestion.question
        });
      }
    });
  } catch (error) {
    res.status(500).json({ error: `操作失败: ${error.message}` });
  }
});

// 获取当前用户信息
app.get('/api/auth/me', authenticateToken, (req, res) => {
  const db = getDatabase();

  db.get('SELECT id, username, email, created_at FROM users WHERE id = ?', [req.user.userId], (err, user) => {
    db.close();

    if (err) {
      return res.status(500).json({ error: '数据库错误' });
    }

    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      created_at: user.created_at
    });
  });
});

// ========== 单词数据API ==========

// 获取当前用户的所有单词
app.get('/api/words', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const language = req.query.language;

  const db = getDatabase();

  let query = 'SELECT * FROM words WHERE user_id = ?';
  let params = [userId];

  if (language) {
    query += ' AND language = ?';
    params.push(language);
  }

  query += ' ORDER BY created_at DESC';

  db.all(query, params, (err, rows) => {
    db.close();

    if (err) {
      return res.status(500).json({ error: '获取单词失败' });
    }

    const words = rows.map(row => ({
      id: row.id,
      word: row.word,
      translation: row.translation,
      language: row.language,
      difficulty: row.difficulty,
      example: row.example || '',
      notes: row.notes || '',
      studyCount: row.study_count,
      correctCount: row.correct_count,
      userId: row.user_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    }));

    res.json({ words });
  });
});

// 保存单词（支持批量）
app.post('/api/words', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const { words } = req.body;

  if (!Array.isArray(words)) {
    return res.status(400).json({ error: '单词数据格式错误' });
  }

  const db = getDatabase();
  const now = new Date().toISOString();
  let savedCount = 0;
  let updatedCount = 0;
  let completed = 0;

  if (words.length === 0) {
    db.close();
    return res.json({ message: '保存成功', saved: 0, updated: 0 });
  }

  words.forEach((wordData) => {
    const word = (wordData.word || '').trim();
    const translation = (wordData.translation || '').trim();
    const language = wordData.language || '英语';
    const difficulty = wordData.difficulty || 'medium';
    const example = (wordData.example || '').trim();
    const notes = (wordData.notes || '').trim();
    const studyCount = wordData.studyCount || 0;
    const correctCount = wordData.correctCount || 0;

    if (!word || !translation) {
      completed++;
      if (completed === words.length) {
        db.close();
        res.json({ message: '保存成功', saved: savedCount, updated: updatedCount });
      }
      return;
    }

    // 检查是否已存在
    db.get(
      'SELECT id FROM words WHERE user_id = ? AND word = ? AND language = ?',
      [userId, word, language],
      (err, existing) => {
        if (err) {
          completed++;
          if (completed === words.length) {
            db.close();
            res.json({ message: '保存成功', saved: savedCount, updated: updatedCount });
          }
          return;
        }

        if (existing) {
          // 更新现有单词
          db.run(
            `UPDATE words SET
              translation = ?, difficulty = ?, example = ?,
              notes = ?, study_count = ?, correct_count = ?,
              updated_at = ?
            WHERE id = ?`,
            [translation, difficulty, example, notes, studyCount, correctCount, now, existing.id],
            () => {
              updatedCount++;
              completed++;
              if (completed === words.length) {
                db.close();
                res.json({ message: '保存成功', saved: savedCount, updated: updatedCount });
              }
            }
          );
        } else {
          // 插入新单词
          db.run(
            `INSERT INTO words 
            (user_id, word, translation, language, difficulty, 
             example, notes, study_count, correct_count, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [userId, word, translation, language, difficulty, example, notes, studyCount, correctCount, now, now],
            () => {
              savedCount++;
              completed++;
              if (completed === words.length) {
                db.close();
                res.json({ message: '保存成功', saved: savedCount, updated: updatedCount });
              }
            }
          );
        }
      }
    );
  });
});

// 删除单词
app.delete('/api/words/:id', authenticateToken, (req, res) => {
  const userId = req.user.userId;
  const wordId = req.params.id;

  const db = getDatabase();

  // 确保只能删除自己的单词
  db.get('SELECT id FROM words WHERE id = ? AND user_id = ?', [wordId, userId], (err, word) => {
    if (err) {
      db.close();
      return res.status(500).json({ error: '数据库错误' });
    }

    if (!word) {
      db.close();
      return res.status(404).json({ error: '单词不存在或无权限删除' });
    }

    db.run('DELETE FROM words WHERE id = ? AND user_id = ?', [wordId, userId], (err) => {
      db.close();
      if (err) {
        return res.status(500).json({ error: '删除失败' });
      }
      res.json({ message: '删除成功' });
    });
  });
});

// ========== 用户管理API（管理员） ==========

// 获取所有用户（仅管理员）
app.get('/api/users', authenticateToken, adminRequired, (req, res) => {
  const db = getDatabase();

  db.all('SELECT id, username, email, created_at, last_login FROM users', [], (err, rows) => {
    db.close();

    if (err) {
      return res.status(500).json({ error: '获取用户列表失败' });
    }

    const users = rows.map(row => ({
      id: row.id,
      username: row.username,
      email: row.email,
      created_at: row.created_at,
      last_login: row.last_login
    }));

    res.json({ users });
  });
});

// ========== 健康检查 ==========
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// ========== 初始化并启动服务器 ==========
async function startServer() {
  try {
    // 初始化数据库
    await initDatabase();

    // 创建默认管理员账户（如果不存在）
    const db = getDatabase();
    db.get('SELECT id FROM users WHERE username = ?', ['admin'], (err, row) => {
      if (err) {
        console.error('检查管理员账户错误:', err);
        db.close();
        return;
      }

      if (!row) {
        const defaultPassword = 'admin123';
        bcrypt.hash(defaultPassword, 10, (err, hash) => {
          if (err) {
            console.error('创建管理员账户错误:', err);
            db.close();
            return;
          }

          const securityQuestions = JSON.stringify([
            { question: '您第一只宠物的名字是什么？', answer: 'admin' }
          ]);

          db.run(
            'INSERT INTO users (username, email, password, security_questions, created_at) VALUES (?, ?, ?, ?, ?)',
            ['admin', 'admin@example.com', hash, securityQuestions, new Date().toISOString()],
            (err) => {
              db.close();
              if (err) {
                console.error('创建管理员账户错误:', err);
              } else {
                console.log('默认管理员账户已创建: admin/admin123');
              }
            }
          );
        });
      } else {
        db.close();
      }
    });

    // 启动服务器
    app.listen(PORT, () => {
      console.log(`服务器运行在端口 ${PORT}`);
      console.log(`API地址: http://localhost:${PORT}/api`);
      console.log(`健康检查: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error('启动服务器失败:', error);
    process.exit(1);
  }
}

startServer();
