// 從目前選取的 H5P 題組接收作答結果。
(function () {
  const status = document.getElementById('quiz-status');
  const attachedFrames = new WeakSet();
  let activeIframe = null;

  function showStatus(message, isError) {
    status.textContent = message;
    status.classList.toggle('error', Boolean(isError));
  }

  function getStatement(event) {
    const data = event && event.data ? event.data : event;
    return data && data.statement ? data.statement : data;
  }

  function isAnswered(statement) {
    const verb = statement && statement.verb;
    const verbId = verb && typeof verb.id === 'string' ? verb.id : '';
    const display = verb && verb.display ? Object.values(verb.display).join(' ') : '';
    return verbId.endsWith('/answered') || display.toLowerCase() === 'answered';
  }

  function getSubContentIds(statement) {
    const ids = [];
    const extensions = statement.context && statement.context.extensions;

    if (extensions) {
      Object.keys(extensions).forEach(function (key) {
        if (key.toLowerCase().includes('subcontentid') && extensions[key]) {
          ids.push(String(extensions[key]));
        }
      });
    }

    const objectId = statement.object && statement.object.id;
    if (typeof objectId === 'string') {
      ids.push(objectId);
      const match = objectId.match(/[0-9a-f]{8}-[0-9a-f-]{27,}/i);
      if (match) ids.push(match[0]);
    }

    return ids;
  }

  function getQuestionIds(instances) {
    const ids = [];
    instances.forEach(function (instance) {
      const questions = instance && instance.params && instance.params.questions;
      if (!Array.isArray(questions)) return;

      questions.forEach(function (question) {
        if (question && question.subContentId) {
          ids.push(String(question.subContentId));
        }
      });
    });
    return ids;
  }

  function getDurationSeconds(duration) {
    if (typeof duration !== 'string') return null;
    const match = duration.match(/^PT(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?$/);
    if (!match) return null;

    const hours = Number(match[1] || 0);
    const minutes = Number(match[2] || 0);
    const seconds = Number(match[3] || 0);
    return hours * 3600 + minutes * 60 + seconds;
  }

  function waitForDispatcher(iframe) {
    return new Promise(function (resolve, reject) {
      const startedAt = Date.now();
      const timer = window.setInterval(function () {
        try {
          const frameWindow = iframe.contentWindow;
          const h5p = frameWindow && frameWindow.H5P;
          if (h5p && h5p.externalDispatcher &&
              typeof h5p.externalDispatcher.on === 'function' &&
              Array.isArray(h5p.instances) && h5p.instances.length > 0) {
            window.clearInterval(timer);
            resolve({ dispatcher: h5p.externalDispatcher, instances: h5p.instances });
            return;
          }
        } catch (error) {
          window.clearInterval(timer);
          reject(error);
          return;
        }

        if (Date.now() - startedAt > 30000) {
          window.clearInterval(timer);
          reject(new Error('等待 H5P 題目初始化逾時，請重新載入頁面。'));
        }
      }, 100);
    });
  }

  function connectToH5P(iframe, difficulty, providedQuestionIds, questionTotal) {
    if (!iframe || attachedFrames.has(iframe)) return;
    attachedFrames.add(iframe);
    activeIframe = iframe;

    waitForDispatcher(iframe).then(function (h5p) {
      const questionIds = Array.isArray(providedQuestionIds)
        ? providedQuestionIds
        : getQuestionIds(h5p.instances);
      const total = Number.isInteger(questionTotal) ? questionTotal : questionIds.length;
      let answeredCount = 0;

      h5p.dispatcher.on('xAPI', function (event) {
        if (iframe !== activeIframe) return;

        const statement = getStatement(event);
        if (!statement || !isAnswered(statement)) return;

        const result = statement.result;
        if (!result || typeof result.success !== 'boolean') {
          console.warn('H5P answered 事件沒有 result.success，略過這筆作答。', statement);
          return;
        }

        answeredCount += 1;
        const questionIdsInStatement = getSubContentIds(statement);
        let questionNumber = questionIds.findIndex(function (id) {
          return questionIdsInStatement.includes(id);
        }) + 1;

        if (questionNumber === 0) questionNumber = answeredCount;

        const answeredAt = statement.timestamp || new Date().toISOString();
        const durationSeconds = getDurationSeconds(result.duration);
        if (typeof window.onAnswer === 'function') {
          window.onAnswer(questionNumber, result.success, answeredAt, durationSeconds);
        } else {
          console.error('找不到 sketch.js 的 onAnswer 函式，無法顯示作答結果。');
        }
      });

      const levelName = difficulty === 'hard' ? '困難' : '簡單';
      showStatus(
        levelName + '題組已就緒，共 ' + total + ' 題。',
        false
      );
    }).catch(function (error) {
      if (iframe !== activeIframe) return;
      console.error('無法連接 H5P 作答事件：', error);
      showStatus('無法連接題組作答紀錄：' + error.message, true);
    });
  }

  window.addEventListener('h5p:ready', function (event) {
    connectToH5P(
      event.detail.iframe,
      event.detail.difficulty,
      event.detail.questionIds,
      event.detail.questionTotal
    );
  });

  window.h5pReady.then(function (iframe) {
    if (iframe) {
      connectToH5P(
        iframe,
        window.currentDifficulty,
        window.currentQuestionIds,
        window.currentQuestionTotal
      );
    } else {
      showStatus('題組沒有載入，請確認 h5p/quiz 資料夾和 Live Server。', true);
    }
  }).catch(function (error) {
    console.error('H5P 題組初始化失敗：', error);
    showStatus('H5P 題組初始化失敗：' + error.message, true);
  });
}());
