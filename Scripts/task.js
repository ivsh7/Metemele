(function () {
    'use strict';

    var TASK_SELECTOR = '.task';

    function normalize(value) {
        return String(value || '')
            .toLowerCase()
            .replace(/ё/g, 'е')
            .replace(/[.,;:!?"'«»()\-–—]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function isText(input) {
        return input.type === 'text' || input.type === 'number';
    }

    function isChoice(input) {
        return input.type === 'radio' || input.type === 'checkbox';
    }

    function optionText(input) {
        var label = input.closest('label');
        var text = label ? label.textContent : input.value;
        return normalize(text);
    }

    function tasks() {
        return Array.prototype.slice.call(document.querySelectorAll(TASK_SELECTOR));
    }

    /* Радиокнопки без name работают как чекбоксы. Даём им общее имя внутри задания. */
    function prepare(task, index) {
        var radios = Array.prototype.slice.call(task.querySelectorAll('input[type="radio"]'));
        var nameless = radios.filter(function (input) { return !input.name; });

        if (nameless.length > 1) {
            nameless.forEach(function (input) {
                input.name = 'task-' + index;
            });
        }
    }

    function clearMarks(task) {
        task.classList.remove('is-correct', 'is-wrong');

        Array.prototype.slice.call(task.querySelectorAll('.option')).forEach(function (label) {
            label.classList.remove('is-right', 'is-wrong');
        });

        var feedback = task.querySelector('.task-feedback');
        if (feedback) {
            feedback.textContent = '';
            feedback.classList.add('is-hidden');
        }
    }

    function textCheck(textInputs) {
        var ok = true;
        var empty = false;
        var answers = [];

        textInputs.forEach(function (input) {
            var accepted = String(input.dataset.answer || '')
                .split('|')
                .map(normalize)
                .filter(Boolean);
            var value = normalize(input.value);

            answers = answers.concat(accepted[0] || '');

            if (!value) {
                empty = true;
                return;
            }

            if (accepted.indexOf(value) === -1) {
                ok = false;
            }
        });

        if (empty) {
            return { ok: false, message: 'Впишите ответ.' };
        }

        return {
            ok: ok,
            message: ok ? 'Верно.' : 'Неверно. Правильный ответ: ' + answers.join(' / ')
        };
    }

    function choiceCheck(choices) {
        var checked = choices.filter(function (input) { return input.checked; });
        var correct = choices.filter(function (input) { return input.hasAttribute('data-correct'); });
        var ok = false;
        var message;

        if (choices[0].type === 'radio') {
            ok = checked.length === 1 && checked[0].hasAttribute('data-correct');
        } else {
            ok = correct.length > 0 &&
                checked.length === correct.length &&
                checked.every(function (input) { return input.hasAttribute('data-correct'); });
        }

        choices.forEach(function (input) {
            var label = input.closest('label');
            if (!label) {
                return;
            }

            if (input.hasAttribute('data-correct')) {
                label.classList.add('is-right');
            } else if (input.checked) {
                label.classList.add('is-wrong');
            }
        });

        if (checked.length === 0) {
            return { ok: false, message: 'Выберите ответ.' };
        }

        if (!ok) {
            message = 'Неверно. Правильный ответ: ' + correct.map(optionText).join(', ');
        }

        return { ok: ok, message: message || 'Верно.' };
    }

    function checkTask(task) {
        var inputs = Array.prototype.slice.call(task.querySelectorAll('input'));
        var textInputs = inputs.filter(isText);
        var choices = inputs.filter(isChoice);
        var result;

        clearMarks(task);

        if (!inputs.length) {
            return { ok: false, message: 'В задании нет полей для ответа.' };
        }

        result = textInputs.length ? textCheck(textInputs) : choiceCheck(choices);

        var feedback = task.querySelector('.task-feedback');
        if (!feedback) {
            feedback = document.createElement('p');
            feedback.className = 'task-feedback';
            task.appendChild(feedback);
        }

        feedback.textContent = result.message;
        feedback.classList.remove('is-hidden');
        task.classList.add(result.ok ? 'is-correct' : 'is-wrong');

        return result;
    }

    function buildPanel() {
        var panel = document.createElement('div');
        panel.className = 'tasks-panel';

        panel.innerHTML =
            '<p class="tasks-summary" role="status" aria-live="polite"></p>' +
            '<div class="tasks-buttons">' +
            '<button type="button" class="tasks-check cormorant">Проверить</button>' +
            '<button type="button" class="tasks-reset cormorant">Сбросить</button>' +
            '</div>';

        return panel;
    }

    function reset(allTasks, summary) {
        allTasks.forEach(function (task) {
            clearMarks(task);

            Array.prototype.slice.call(task.querySelectorAll('input')).forEach(function (input) {
                if (isText(input)) {
                    input.value = '';
                } else {
                    input.checked = false;
                }
            });
        });

        summary.textContent = '';
    }

    document.addEventListener('DOMContentLoaded', function () {
        var allTasks = tasks();

        if (!allTasks.length) {
            return;
        }

        allTasks.forEach(prepare);

        var panel = buildPanel();
        var summary = panel.querySelector('.tasks-summary');
        var last = allTasks[allTasks.length - 1];

        if (last.parentNode) {
            last.parentNode.insertBefore(panel, last.nextSibling);
        }

        panel.querySelector('.tasks-check').addEventListener('click', function () {
            var correct = 0;
            var stats = window.MeTeStats;

            allTasks.forEach(function (task) {
                if (checkTask(task).ok) {
                    correct += 1;
                }
            });

            summary.textContent = 'Верных заданий: ' + correct + ' из ' + allTasks.length;

            if (stats) {
                stats.addAttempt(stats.categoryFromPage(), correct, allTasks.length - correct);
            }
        });

        panel.querySelector('.tasks-reset').addEventListener('click', function () {
            reset(allTasks, summary);
        });
    });
})();
