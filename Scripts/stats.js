/* Общее хранилище статистики: ответы и пройденные тесты. */
(function () {
    'use strict';

    var STORAGE_KEY = 'metemele-stats';

    var CATEGORIES = [
        { id: 'notes', title: 'Музыкальная нотация', block: 'mete', total: 15 },
        { id: 'modes', title: 'Лады и тональности', block: 'mete', total: 7 },
        { id: 'dynamics', title: 'Динамика и штрихи', block: 'mete', total: 6 },
        { id: 'intervals', title: 'Интервалы', block: 'mete', total: 7 },
        { id: 'chords', title: 'Основные аккорды', block: 'mete', total: 6 },
        { id: 'forms', title: 'Музыкальные формы', block: 'mete', total: 7 },
        { id: 'epochs', title: 'Музыкальные эпохи', block: 'mele', total: 14 },
        { id: 'genres', title: 'Жанры и формы', block: 'mele', total: 10 },
        { id: 'composers', title: 'Великие композиторы', block: 'mele', total: 14 },
        { id: 'russian', title: 'Русская музыка', block: 'mele', total: 10 },
        { id: 'belarus', title: 'Музыка Беларуси', block: 'mele', total: 10 },
        { id: 'georgia', title: 'Музыка Грузии', block: 'mele', total: 10 },
        { id: 'armenia', title: 'Музыка Армении', block: 'mele', total: 10 }
    ];

    function emptyCategory() {
        return { correct: 0, wrong: 0 };
    }

    function emptyStore() {
        return {
            correct: 0,
            wrong: 0,
            tests: 0,
            byCategory: {}
        };
    }

    function readStore() {
        var data;

        try {
            data = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
        } catch (e) {
            data = null;
        }

        if (!data || typeof data !== 'object') {
            return emptyStore();
        }

        data.correct = Number(data.correct) || 0;
        data.wrong = Number(data.wrong) || 0;
        data.tests = Number(data.tests) || 0;

        if (!data.byCategory || typeof data.byCategory !== 'object') {
            data.byCategory = {};
        }

        return data;
    }

    function writeStore(data) {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            /* Если браузер запретил запись, просто ничего не сохраняем. */
        }
    }

    /* «Pages/MeteLessons/notesles1.html» → «notesles1». */
    function lessonKey(path) {
        var name = String(path || '').split('/').pop().split('?')[0].split('#')[0];
        return name.replace(/\.html?$/i, '');
    }

    /* «notesles1» → «notes». */
    function categoryId(key) {
        var match = String(key || '').match(/^([a-z]+)les\d+$/);
        return match ? match[1] : '';
    }

    function categoryById(id) {
        var found = null;

        CATEGORIES.forEach(function (category) {
            if (category.id === id) {
                found = category;
            }
        });

        return found;
    }

    /* Страница теста ссылается назад на свой урок. */
    function categoryFromPage() {
        var link = document.querySelector('a.back-link');
        var id = link ? categoryId(lessonKey(link.getAttribute('href'))) : '';

        return categoryById(id) ? id : '';
    }

    function categoryStats(data, id) {
        var row = data.byCategory[id];

        if (!row || typeof row !== 'object') {
            return { correct: 0, wrong: 0, tests: 0 };
        }

        return {
            correct: Number(row.correct) || 0,
            wrong: Number(row.wrong) || 0,
            tests: Number(row.tests) || 0
        };
    }

    /* Один прогон теста: сколько ответов верных и сколько неверных. */
    function addAttempt(id, correct, wrong) {
        var data;
        var row;

        if (!categoryById(id)) {
            return;
        }

        data = readStore();
        row = data.byCategory[id];

        if (!row || typeof row !== 'object') {
            row = emptyCategory();
            row.tests = 0;
            data.byCategory[id] = row;
        }

        data.correct += correct;
        data.wrong += wrong;
        data.tests += 1;
        row.correct = (Number(row.correct) || 0) + correct;
        row.wrong = (Number(row.wrong) || 0) + wrong;
        row.tests = (Number(row.tests) || 0) + 1;

        writeStore(data);
    }

    /* Удалить всю статистику и отметки пройденных уроков. */
    function clearAll() {
        try {
            window.localStorage.removeItem(STORAGE_KEY);
            window.localStorage.removeItem('metemele-lessons-complete');
        } catch (e) {
            /* Если браузер запретил доступ, просто ничего не делаем. */
        }
    }

    window.MeTeStats = {
        categories: CATEGORIES,
        read: readStore,
        write: writeStore,
        categoryStats: categoryStats,
        categoryById: categoryById,
        categoryFromPage: categoryFromPage,
        lessonKey: lessonKey,
        addAttempt: addAttempt,
        clear: clearAll,
        reset: clearAll
    };
})();
