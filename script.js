document.addEventListener('DOMContentLoaded', () => {
    // Элементы DOM
    const boardElement = document.getElementById('board');
    const mineCountElement = document.getElementById('mine-count');
    const flagCountElement = document.getElementById('flag-count');
    const timerElement = document.getElementById('timer');
    const newGameButton = document.getElementById('new-game');
    const difficultySelect = document.getElementById('difficulty');
    const messageElement = document.getElementById('message');

    // Настройки игры
    const difficulties = {
        easy: { rows: 8, cols: 8, mines: 10 },
        medium: { rows: 10, cols: 10, mines: 15 },
        hard: { rows: 12, cols: 12, mines: 20 },
        expert: { rows: 16, cols: 16, mines: 40 }
    };

    let gameState = {
        board: [],
        mines: [],
        revealed: [],
        flagged: [],
        gameOver: false,
        gameWon: false,
        timer: 0,
        timerInterval: null,
        difficulty: 'medium',
        firstClick: true
    };

    // Инициализация игры
    function initGame() {
        const { rows, cols, mines } = difficulties[gameState.difficulty];

        // Сброс состояния игры
        gameState.board = Array(rows).fill().map(() => Array(cols).fill(0));
        gameState.mines = [];
        gameState.revealed = Array(rows).fill().map(() => Array(cols).fill(false));
        gameState.flagged = Array(rows).fill().map(() => Array(cols).fill(false));
        gameState.gameOver = false;
        gameState.gameWon = false;
        gameState.timer = 0;
        gameState.firstClick = true;

        // Очистка таймера
        if (gameState.timerInterval) {
            clearInterval(gameState.timerInterval);
        }

        // Обновление интерфейса
        mineCountElement.textContent = mines;
        flagCountElement.textContent = 0;
        timerElement.textContent = '0';
        messageElement.className = 'message';

        // Обновление класса сложности для стилей
        boardElement.className = `game-board difficulty-${gameState.difficulty}`;

        // Создание игрового поля
        boardElement.innerHTML = '';
        boardElement.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = i;
                cell.dataset.col = j;

                // Обработчики событий
                cell.addEventListener('click', () => handleCellClick(i, j));
                cell.addEventListener('contextmenu', (e) => {
                    e.preventDefault();
                    handleRightClick(i, j);
                });

                boardElement.appendChild(cell);
            }
        }

        // Запуск таймера
        gameState.timerInterval = setInterval(() => {
            if (!gameState.gameOver && !gameState.gameWon) {
                gameState.timer++;
                timerElement.textContent = gameState.timer;
            }
        }, 1000);
    }

    // Размещение мин после первого хода
    function placeMines(firstRow, firstCol) {
        const { rows, cols, mines } = difficulties[gameState.difficulty];
        let minesPlaced = 0;

        while (minesPlaced < mines) {
            const row = Math.floor(Math.random() * rows);
            const col = Math.floor(Math.random() * cols);

            // Не размещаем мину в первой нажатой ячейке и вокруг нее
            if (
                !gameState.mines.some(mine => mine.row === row && mine.col === col) &&
                !(Math.abs(row - firstRow) <= 1 && Math.abs(col - firstCol) <= 1)
            ) {
                gameState.mines.push({ row, col });
                gameState.board[row][col] = -1; // -1 означает мину
                minesPlaced++;
            }
        }

        // Подсчет мин вокруг каждой ячейки
        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                if (gameState.board[i][j] !== -1) {
                    let count = 0;
                    for (let di = -1; di <= 1; di++) {
                        for (let dj = -1; dj <= 1; dj++) {
                            const ni = i + di;
                            const nj = j + dj;
                            if (
                                ni >= 0 && ni < rows &&
                                nj >= 0 && nj < cols &&
                                gameState.board[ni][nj] === -1
                            ) {
                                count++;
                            }
                        }
                    }
                    gameState.board[i][j] = count;
                }
            }
        }
    }

    // Обработка клика по ячейке
    function handleCellClick(row, col) {
        if (gameState.gameOver || gameState.gameWon || gameState.flagged[row][col]) {
            return;
        }

        // Если это первый ход, размещаем мины
        if (gameState.firstClick) {
            placeMines(row, col);
            gameState.firstClick = false;
        }

        // Если нажали на мину
        if (gameState.board[row][col] === -1) {
            gameState.gameOver = true;
            revealAllMines(row, col);
            messageElement.textContent = 'Игра окончена! Вы проиграли.';
            messageElement.className = 'message lose';
            return;
        }

        // Раскрытие ячейки
        revealCell(row, col);

        // Проверка на победу
        if (checkWin()) {
            gameState.gameWon = true;
            messageElement.textContent = 'Поздравляем! Вы выиграли!';
            messageElement.className = 'message win';
        }
    }

    // Обработка правого клика (флаг)
    function handleRightClick(row, col) {
        if (gameState.gameOver || gameState.gameWon || gameState.revealed[row][col]) {
            return;
        }

        gameState.flagged[row][col] = !gameState.flagged[row][col];
        updateCellDisplay(row, col);

        // Обновление счетчика флагов
        const flagCount = gameState.flagged.flat().filter(Boolean).length;
        flagCountElement.textContent = flagCount;
    }

    // Раскрытие ячейки
    function revealCell(row, col) {
        const { rows, cols } = difficulties[gameState.difficulty];

        if (
            row < 0 || row >= rows ||
            col < 0 || col >= cols ||
            gameState.revealed[row][col] ||
            gameState.flagged[row][col]
        ) {
            return;
        }

        gameState.revealed[row][col] = true;
        updateCellDisplay(row, col);

        // Если ячейка пустая, раскрываем соседние ячейки
        if (gameState.board[row][col] === 0) {
            for (let di = -1; di <= 1; di++) {
                for (let dj = -1; dj <= 1; dj++) {
                    revealCell(row + di, col + dj);
                }
            }
        }
    }

    // Обновление отображения ячейки
    function updateCellDisplay(row, col) {
        const cell = document.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);

        if (gameState.flagged[row][col]) {
            cell.className = 'cell flagged';
        } else if (gameState.revealed[row][col]) {
            cell.className = 'cell revealed';
            if (gameState.board[row][col] > 0) {
                cell.textContent = gameState.board[row][col];
                cell.classList.add(`cell-${gameState.board[row][col]}`);
            }
        } else {
            cell.className = 'cell';
            cell.textContent = '';
            cell.className = cell.className.replace(/\bcell-\d+\b/g, '');
        }
    }

    // Раскрытие всех мин при проигрыше
    function revealAllMines(explodedRow, explodedCol) {
        // Сначала показываем все мины
        gameState.mines.forEach(mine => {
            const { row, col } = mine;
            const cell = document.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);

            // Помечаем ячейку как мину
            cell.classList.add('mine');

            // Если это взорвавшаяся мина, добавляем класс exploded
            if (row === explodedRow && col === explodedCol) {
                cell.classList.add('exploded');
            }

            // Обновляем состояние ячейки
            gameState.revealed[row][col] = true;
        });

        // Показываем неправильно поставленные флаги
        const { rows, cols } = difficulties[gameState.difficulty];
        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                if (gameState.flagged[i][j] && gameState.board[i][j] !== -1) {
                    const cell = document.querySelector(`.cell[data-row="${i}"][data-col="${j}"]`);
                    cell.classList.add('revealed');
                    cell.textContent = '❌';
                }
            }
        }
    }

    // Проверка на победу
    function checkWin() {
        const { rows, cols } = difficulties[gameState.difficulty];
        const totalCells = rows * cols;
        const mineCount = difficulties[gameState.difficulty].mines;
        const revealedCount = gameState.revealed.flat().filter(Boolean).length;

        return revealedCount === totalCells - mineCount;
    }

    // Обработчики событий
    newGameButton.addEventListener('click', initGame);

    difficultySelect.addEventListener('change', () => {
        gameState.difficulty = difficultySelect.value;
        initGame();
    });

    // Начало игры
    initGame();
});
