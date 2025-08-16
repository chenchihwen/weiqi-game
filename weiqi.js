class WeiQiGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.boardSize = 19;
        this.cellSize = 30;
        this.margin = 30;
        this.currentPlayer = 'black'; // 'black' or 'white'
        this.board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(null));
        this.moveHistory = [];

        // 统计信息
        this.stats = {
            blackCaptured: 0,    // 黑棋被吃数量
            whiteCaptured: 0,    // 白棋被吃数量
            blackOnBoard: 0,     // 黑棋在盘数量
            whiteOnBoard: 0      // 白棋在盘数量
        };

        this.init();
    }

    init() {
        this.drawBoard();
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        this.updatePlayerDisplay();
        this.updateStats();
    }

    drawBoard() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制棋盘背景
        this.ctx.fillStyle = '#DEB887';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 绘制网格线
        this.ctx.strokeStyle = '#000';
        this.ctx.lineWidth = 1;

        for (let i = 0; i < this.boardSize; i++) {
            // 垂直线
            this.ctx.beginPath();
            this.ctx.moveTo(this.margin + i * this.cellSize, this.margin);
            this.ctx.lineTo(this.margin + i * this.cellSize, this.margin + (this.boardSize - 1) * this.cellSize);
            this.ctx.stroke();

            // 水平线
            this.ctx.beginPath();
            this.ctx.moveTo(this.margin, this.margin + i * this.cellSize);
            this.ctx.lineTo(this.margin + (this.boardSize - 1) * this.cellSize, this.margin + i * this.cellSize);
            this.ctx.stroke();
        }

        // 绘制星位点
        const starPoints = [
            [3, 3], [3, 9], [3, 15],
            [9, 3], [9, 9], [9, 15],
            [15, 3], [15, 9], [15, 15]
        ];

        this.ctx.fillStyle = '#000';
        starPoints.forEach(([x, y]) => {
            this.ctx.beginPath();
            this.ctx.arc(
                this.margin + x * this.cellSize,
                this.margin + y * this.cellSize,
                3, 0, 2 * Math.PI
            );
            this.ctx.fill();
        });

        // 绘制已下的棋子
        this.drawStones();
    }

    drawStones() {
        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col]) {
                    this.drawStone(col, row, this.board[row][col]);
                }
            }
        }
    }

    drawStone(x, y, color) {
        const centerX = this.margin + x * this.cellSize;
        const centerY = this.margin + y * this.cellSize;
        const radius = this.cellSize * 0.4;

        // 绘制棋子阴影
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.arc(centerX + 2, centerY + 2, radius, 0, 2 * Math.PI);
        this.ctx.fill();

        // 绘制棋子
        if (color === 'black') {
            this.ctx.fillStyle = '#000';
        } else {
            this.ctx.fillStyle = '#fff';
            this.ctx.strokeStyle = '#000';
            this.ctx.lineWidth = 1;
        }

        this.ctx.beginPath();
        this.ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
        this.ctx.fill();

        if (color === 'white') {
            this.ctx.stroke();
        }
    }

    handleClick(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // 计算最近的交叉点
        const col = Math.round((x - this.margin) / this.cellSize);
        const row = Math.round((y - this.margin) / this.cellSize);

        // 检查是否在棋盘范围内
        if (col >= 0 && col < this.boardSize && row >= 0 && row < this.boardSize) {
            this.makeMove(col, row);
        }
    }

    makeMove(col, row) {
        // 检查该位置是否已有棋子
        if (this.board[row][col] !== null) {
            this.updateStatus('该位置已有棋子！');
            return false;
        }

        // 临时下棋，用于检查是否合法
        this.board[row][col] = this.currentPlayer;

        // 检查并移除被吃掉的对方棋子
        const opponent = this.currentPlayer === 'black' ? 'white' : 'black';
        let capturedStones = 0;

        // 检查四个方向的对方棋子群是否被吃
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
        for (let [dx, dy] of directions) {
            const newRow = row + dy;
            const newCol = col + dx;

            if (this.isValidPosition(newCol, newRow) &&
                this.board[newRow][newCol] === opponent) {

                const group = this.getGroup(newCol, newRow);
                if (this.getLiberties(group).length === 0) {
                    // 这个对方棋子群没有气，被吃掉
                    for (let stone of group) {
                        this.board[stone.row][stone.col] = null;
                        capturedStones++;
                    }

                    // 更新被吃统计
                    if (opponent === 'black') {
                        this.stats.blackCaptured += group.length;
                    } else {
                        this.stats.whiteCaptured += group.length;
                    }
                }
            }
        }

        // 检查自己的棋子是否自杀（下完后自己没有气）
        const myGroup = this.getGroup(col, row);
        const myLiberties = this.getLiberties(myGroup);

        if (myLiberties.length === 0 && capturedStones === 0) {
            // 自杀手，不允许
            this.board[row][col] = null;
            this.updateStatus('不能自杀！');
            return false;
        }

        // 记录这一步
        this.moveHistory.push({
            col: col,
            row: row,
            player: this.currentPlayer,
            board: this.board.map(row => [...row]), // 深拷贝棋盘状态
            captured: capturedStones
        });

        // 更新在盘棋子统计
        this.updateBoardStats();

        // 重绘棋盘
        this.drawBoard();

        // 更新统计显示
        this.updateStats();

        // 显示吃子信息
        if (capturedStones > 0) {
            this.updateStatus(`${this.currentPlayer === 'black' ? '黑棋' : '白棋'}吃掉了${capturedStones}个子！`);
        } else {
            this.updateStatus('');
        }

        // 切换玩家
        this.currentPlayer = this.currentPlayer === 'black' ? 'white' : 'black';
        this.updatePlayerDisplay();

        return true;
    }

    // 检查位置是否在棋盘内
    isValidPosition(col, row) {
        return col >= 0 && col < this.boardSize && row >= 0 && row < this.boardSize;
    }

    // 获取连通的棋子群
    getGroup(col, row) {
        const color = this.board[row][col];
        if (!color) return [];

        const group = [];
        const visited = new Set();
        const stack = [{ col, row }];

        while (stack.length > 0) {
            const { col: currentCol, row: currentRow } = stack.pop();
            const key = `${currentCol},${currentRow}`;

            if (visited.has(key)) continue;
            visited.add(key);

            if (this.board[currentRow][currentCol] === color) {
                group.push({ col: currentCol, row: currentRow });

                // 检查四个方向
                const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
                for (let [dx, dy] of directions) {
                    const newCol = currentCol + dx;
                    const newRow = currentRow + dy;
                    const newKey = `${newCol},${newRow}`;

                    if (this.isValidPosition(newCol, newRow) && !visited.has(newKey)) {
                        stack.push({ col: newCol, row: newRow });
                    }
                }
            }
        }

        return group;
    }

    // 获取棋子群的气（空位）
    getLiberties(group) {
        const liberties = new Set();

        for (let stone of group) {
            const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
            for (let [dx, dy] of directions) {
                const newCol = stone.col + dx;
                const newRow = stone.row + dy;

                if (this.isValidPosition(newCol, newRow) &&
                    this.board[newRow][newCol] === null) {
                    liberties.add(`${newCol},${newRow}`);
                }
            }
        }

        return Array.from(liberties).map(key => {
            const [col, row] = key.split(',').map(Number);
            return { col, row };
        });
    }

    updatePlayerDisplay() {
        const playerElement = document.getElementById('currentPlayer');
        if (this.currentPlayer === 'black') {
            playerElement.textContent = '当前玩家: 黑棋';
            playerElement.className = 'current-player black-turn';
        } else {
            playerElement.textContent = '当前玩家: 白棋';
            playerElement.className = 'current-player white-turn';
        }
    }

    updateStatus(message) {
        document.getElementById('gameStatus').textContent = message || '点击棋盘下棋';
    }

    // 更新在盘棋子统计
    updateBoardStats() {
        let blackCount = 0;
        let whiteCount = 0;

        for (let row = 0; row < this.boardSize; row++) {
            for (let col = 0; col < this.boardSize; col++) {
                if (this.board[row][col] === 'black') {
                    blackCount++;
                } else if (this.board[row][col] === 'white') {
                    whiteCount++;
                }
            }
        }

        this.stats.blackOnBoard = blackCount;
        this.stats.whiteOnBoard = whiteCount;
    }

    // 更新统计显示
    updateStats() {
        document.getElementById('blackOnBoard').textContent = this.stats.blackOnBoard;
        document.getElementById('whiteOnBoard').textContent = this.stats.whiteOnBoard;
        document.getElementById('blackCaptured').textContent = this.stats.blackCaptured;
        document.getElementById('whiteCaptured').textContent = this.stats.whiteCaptured;
    }

    resetGame() {
        this.board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(null));
        this.currentPlayer = 'black';
        this.moveHistory = [];

        // 重置统计
        this.stats = {
            blackCaptured: 0,
            whiteCaptured: 0,
            blackOnBoard: 0,
            whiteOnBoard: 0
        };

        this.drawBoard();
        this.updatePlayerDisplay();
        this.updateStats();
        this.updateStatus('游戏重新开始');
    }

    undoMove() {
        if (this.moveHistory.length === 0) {
            this.updateStatus('没有可以悔棋的步数');
            return;
        }

        // 移除最后一步
        this.moveHistory.pop();

        if (this.moveHistory.length > 0) {
            // 恢复到上一步的棋盘状态
            const lastMove = this.moveHistory[this.moveHistory.length - 1];
            this.board = lastMove.board.map(row => [...row]);
            this.currentPlayer = lastMove.player === 'black' ? 'white' : 'black';
        } else {
            // 如果没有历史记录，重置棋盘
            this.board = Array(this.boardSize).fill().map(() => Array(this.boardSize).fill(null));
            this.currentPlayer = 'black';
        }

        // 重新计算统计信息
        this.recalculateStats();

        this.drawBoard();
        this.updatePlayerDisplay();
        this.updateStats();
        this.updateStatus('已悔棋');
    }

    // 重新计算所有统计信息（用于悔棋后）
    recalculateStats() {
        // 重置统计
        this.stats.blackCaptured = 0;
        this.stats.whiteCaptured = 0;

        // 从历史记录中重新计算被吃棋子数
        for (let move of this.moveHistory) {
            if (move.captured > 0) {
                const opponent = move.player === 'black' ? 'white' : 'black';
                if (opponent === 'black') {
                    this.stats.blackCaptured += move.captured;
                } else {
                    this.stats.whiteCaptured += move.captured;
                }
            }
        }

        // 更新在盘棋子统计
        this.updateBoardStats();
    }
}

// 全局函数供HTML调用
let game;

function resetGame() {
    game.resetGame();
}

function undoMove() {
    game.undoMove();
}

// 页面加载完成后初始化游戏
window.addEventListener('load', () => {
    game = new WeiQiGame();
});