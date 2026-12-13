(function () {
    'use strict';

    var LESSONS_KEY = 'metemele-lessons-complete';

    function readLessons() {
        var data;

        try {
            data = JSON.parse(window.localStorage.getItem(LESSONS_KEY) || 'null');
        } catch (e) {
            data = null;
        }

        return data && typeof data === 'object' ? data : {};
    }

    function isDone(lessons, key) {
        return lessons[key] === true;
    }

    /* Сколько уроков категории пройдено. */
    function completedIn(lessons, category) {
        var done = 0;

        Object.keys(lessons).forEach(function (key) {
            if (window.MeTeStats.lessonKey(key).indexOf(category.id + 'les') === 0 && isDone(lessons, key)) {
                done += 1;
            }
        });

        return done;
    }

    /* Сколько уроков блока (mete или mele) пройдено. */
    function completedInBlock(lessons, block) {
        return window.MeTeStats.categories.reduce(function (sum, category) {
            return category.block === block ? sum + completedIn(lessons, category) : sum;
        }, 0);
    }

    function card(title, value, rows) {
        var box = document.createElement('div');
        var head = document.createElement('h3');
        var number = document.createElement('p');

        box.className = 'les-card stat-card';
        head.className = 'les-head cormorant';
        head.textContent = title;
        number.className = 'stat-value cormorant';
        number.textContent = String(value);

        box.appendChild(head);
        box.appendChild(number);

        (rows || []).forEach(function (row) {
            var line = document.createElement('p');

            line.className = 'les-desc cormorant stat-row';
            line.textContent = row;
            box.appendChild(line);
        });

        return box;
    }

    function categoryCard(lessons, stats, category) {
        var own = window.MeTeStats.categoryStats(stats, category.id);
        var box = card(category.title, completedIn(lessons, category), [
            'Уроков пройдено: ' + completedIn(lessons, category) + ' из ' + category.total,
            'Тестов пройдено: ' + own.tests,
            'Верных ответов: ' + own.correct,
            'Неверных ответов: ' + own.wrong
        ]);

        if (category.total === 0) {
            var soon = document.createElement('span');

            soon.className = 'les-soon cormorant stat-soon';
            soon.textContent = 'Уроки скоро';
            box.appendChild(soon);
        }

        return box;
    }

    function blockTotal(block) {
        return window.MeTeStats.categories.reduce(function (sum, category) {
            return category.block === block ? sum + category.total : sum;
        }, 0);
    }

    function fill(id, cards) {
        var wrap = document.getElementById(id);

        if (!wrap) {
            return;
        }

        cards.forEach(function (item) {
            wrap.appendChild(item);
        });
    }

    function clearContainers() {
        ['stats-total', 'stats-theory', 'stats-literature'].forEach(function (id) {
            var wrap = document.getElementById(id);
            if (wrap) {
                wrap.innerHTML = '';
            }
        });
    }

    function init() {
        clearContainers();
        var lessons;
        var stats;
        var mete;
        var mele;

        if (!window.MeTeStats) {
            return;
        }

        lessons = readLessons();
        stats = window.MeTeStats.read();
        mete = window.MeTeStats.categories.filter(function (category) { return category.block === 'mete'; });
        mele = window.MeTeStats.categories.filter(function (category) { return category.block === 'mele'; });

        fill('stats-total', [
            card('Уроков пройдено', completedInBlock(lessons, 'mete') + completedInBlock(lessons, 'mele'), [
                'Из ' + (blockTotal('mete') + blockTotal('mele')) + ' доступных уроков'
            ]),
            card('Пройдено в теории', completedInBlock(lessons, 'mete'), [
                'Из ' + blockTotal('mete') + ' уроков музыкальной теории'
            ]),
            card('Пройдено в литературе', completedInBlock(lessons, 'mele'), [
                'Из ' + blockTotal('mele') + ' уроков музыкальной литературы'
            ]),
            card('Правильных ответов', stats.correct, ['За всё время']),
            card('Неправильных ответов', stats.wrong, ['За всё время']),
            card('Тестов пройдено', stats.tests, ['Каждое нажатие «Проверить» — один тест'])
        ]);

        fill('stats-theory', mete.map(function (category) {
            return categoryCard(lessons, stats, category);
        }));

        fill('stats-literature', mele.map(function (category) {
            return categoryCard(lessons, stats, category);
        }));
    }

    function bindClearButton() {
        var button = document.getElementById('stat-clear');

        if (!button) {
            return;
        }

        button.addEventListener('click', function () {
            if (!window.confirm('Удалить всю статистику и отметки пройденных уроков?')) {
                return;
            }

            if (window.MeTeStats && typeof window.MeTeStats.clear === 'function') {
                window.MeTeStats.clear();
            }

            init();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            init();
            bindClearButton();
        });
    } else {
        init();
        bindClearButton();
    }
})();
