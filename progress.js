(function (global) {
  "use strict";

  const STORAGE_KEY = "speakLumeStudentProgress";
  const LESSON_IDS = ["lesson1", "lesson2"];
  const LEVELS = ["basic", "medium", "hard"];
  let storageError = "";

  function createDefaultProgress() {
    const lessons = {};

    LESSON_IDS.forEach(function (lessonId) {
      lessons[lessonId] = {
        completed: false,
        scores: { basic: 0, medium: 0, hard: 0 },
        levelCompleted: { basic: false, medium: false, hard: false }
      };
    });

    return { lessons: lessons };
  }

  function isValidProgress(progress) {
    return progress &&
      progress.lessons &&
      typeof progress.lessons === "object";
  }

  function normalizeProgress(progress) {
    const normalized = createDefaultProgress();

    if (!isValidProgress(progress)) {
      return normalized;
    }

    LESSON_IDS.forEach(function (lessonId) {
      const savedLesson = progress.lessons[lessonId];
      if (!savedLesson) {
        return;
      }

      LEVELS.forEach(function (level) {
        const score = savedLesson.scores && savedLesson.scores[level];
        const completed = savedLesson.levelCompleted &&
          savedLesson.levelCompleted[level];

        normalized.lessons[lessonId].scores[level] =
          typeof score === "number" && score >= 0 && score <= 5
            ? score
            : 0;
        normalized.lessons[lessonId].levelCompleted[level] =
          completed === true;
      });

      normalized.lessons[lessonId].completed =
        LEVELS.every(function (level) {
          return normalized.lessons[lessonId].levelCompleted[level];
        });
    });

    return normalized;
  }

  function loadProgress() {
    storageError = "";

    try {
      const savedProgress = global.localStorage.getItem(STORAGE_KEY);
      if (!savedProgress) {
        return createDefaultProgress();
      }

      return normalizeProgress(JSON.parse(savedProgress));
    } catch (error) {
      storageError = error.message || "Unable to read saved progress.";
      console.error("SpeakLume progress could not be loaded:", error);
      return createDefaultProgress();
    }
  }

  function saveProgress(progress) {
    storageError = "";

    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      return true;
    } catch (error) {
      storageError = error.message || "Unable to save progress.";
      console.error("SpeakLume progress could not be saved:", error);
      return false;
    }
  }

  function saveLessonScore(lessonId, level, score, total, levelCompleted) {
    if (
      LESSON_IDS.indexOf(lessonId) === -1 ||
      LEVELS.indexOf(level) === -1 ||
      typeof score !== "number" ||
      typeof total !== "number" ||
      total <= 0 ||
      score < 0 ||
      score > total
    ) {
      console.error("Invalid lesson progress data:", {
        lessonId: lessonId,
        level: level,
        score: score,
        total: total
      });
      return false;
    }

    const progress = loadProgress();
    const lesson = progress.lessons[lessonId];
    const previousLevelCompleted =
      lesson.levelCompleted[level] === true;

    if (levelCompleted === true || !previousLevelCompleted) {
      lesson.scores[level] = score;
    }
    lesson.levelCompleted[level] =
      levelCompleted === true || previousLevelCompleted;
    lesson.completed = LEVELS.every(function (quizLevel) {
      return lesson.levelCompleted[quizLevel];
    });

    return saveProgress(progress);
  }

  function getDashboardData() {
    const progress = loadProgress();
    let completedLessons = 0;

    LESSON_IDS.forEach(function (lessonId) {
      if (progress.lessons[lessonId].completed) {
        completedLessons += 1;
      }
    });

    return {
      completedLessons: completedLessons,
      totalLessons: LESSON_IDS.length,
      overallProgress: Math.round(
        (completedLessons / LESSON_IDS.length) * 100
      ),
      lessons: progress.lessons
    };
  }

  global.SpeakLumeProgress = {
    saveLessonScore: saveLessonScore,
    getDashboardData: getDashboardData,
    getStorageKey: function () {
      return STORAGE_KEY;
    },
    getStorageError: function () {
      return storageError;
    }
  };
})(window);
