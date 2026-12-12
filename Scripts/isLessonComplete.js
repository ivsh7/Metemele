(function () {
    'use strict';

    var STORAGE_KEY = 'metemele-lessons-complete';

    function readStore() {
        try {
            var raw = window.localStorage.getItem(STORAGE_KEY);
            var data = raw ? JSON.parse(raw) : {};
            return data && typeof data === 'object' ? data : {};
        } catch (e) {
            return {};
        }
    }

    function writeStore(data) {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (e) {
            /* Если браузер запретил запись, просто ничего не сохраняем. */
        }
    }

    /* Имя файла урока без пути и расширения: «epochsles1». */
    function lessonKey(path) {
        var name = String(path || '').split('/').pop().split('?')[0].split('#')[0];
        return name.replace(/\.html?$/i, '');
    }

    /* Страница теста ссылается назад на свой урок. Берём ключ оттуда. */
    function backLinkKey() {
        var link = document.querySelector('a.back-link');
        return link ? lessonKey(link.getAttribute('href')) : '';
    }

    function markComplete(key) {
        var data;

        if (!key) {
            return;
        }

        data = readStore();
        if (data[key]) {
            return;
        }

        data[key] = true;
        writeStore(data);
    }

    /* Страница теста: урок пройден, если верно хотя бы одно задание. */
    function watchTasks() {
        var key;

        if (!document.querySelector('.task')) {
            return;
        }

        key = backLinkKey();
        if (!key) {
            return;
        }

        document.addEventListener('click', function (event) {
            var button = event.target.closest ? event.target.closest('.tasks-check') : null;

            if (!button) {
                return;
            }

            /* task.js ставит классы is-correct, поэтому проверяем после него. */
            window.setTimeout(function () {
                if (document.querySelector('.task.is-correct')) {
                    markComplete(key);
                }
            }, 0);
        });
    }

    /* Каталог уроков: у пройденных уроков меняется текст кнопки. */
    function updateCatalog() {
        var links = document.querySelectorAll('.les-start');
        var data = readStore();

        Array.prototype.forEach.call(links, function (link) {
            var key = lessonKey(link.getAttribute('href'));

            if (!key || !data[key]) {
                return;
            }

            link.textContent = 'Урок пройден';
            link.classList.add('les-complete');
        });
    }

    function init() {
        watchTasks();
        updateCatalog();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
