// 메인 게임 클래스
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvas.width = CONFIG.CANVAS_WIDTH;
        this.canvas.height = CONFIG.CANVAS_HEIGHT;
        
        // 게임 상태
        this.gold = CONFIG.STARTING_GOLD;
        this.lives = CONFIG.STARTING_LIVES;
        this.currentWave = 0;
        this.maxWaves = 30;
        this.waveInProgress = false;
        this.gameOver = false;
        this.victory = false;
        this.score = 0;
        this.monstersKilled = 0;
        
        // 게임 객체
        this.towers = [];
        this.monsters = [];
        this.projectiles = [];
        this.damageNumbers = [];
        this.goldEffects = [];
        
        // UI
        this.ui = new UI(this);
        this.mouseX = 0;
        this.mouseY = 0;
        
        // 랭킹 시스템
        this.ranking = new RankingSystem();
        
        // 웨이브 관리
        this.waveMonsters = [];
        this.spawnTimer = 0;
        this.spawnInterval = 1.0;
        this.monstersSpawned = 0;
        this.monstersInWave = 0;
        
        // 이벤트 리스너
        this.setupEventListeners();
        
        // 타일 맵에서 경로 생성
        this.generatePathFromTiles();
        
        // 게임 루프
        this.lastTime = performance.now();
        this.animate();
    }
    
    generatePathFromTiles() {
        // S자 경로 생성: (1,8) -> 위로 -> 오른쪽 -> 아래 -> 오른쪽 -> 위로 -> (18,1)
        const waypoints = [];
        const gameAreaTop = CONFIG.TOP_BAR_HEIGHT;
        const gameAreaWidth = CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH;
        const gameAreaHeight = CONFIG.CANVAS_HEIGHT - CONFIG.TOP_BAR_HEIGHT;
        
        // 맵을 게임 영역 중앙에 배치하기 위한 오프셋 계산 (우측 패널 제외)
        const mapWidth = CONFIG.GRID_COLS * CONFIG.GRID_SIZE;
        const mapHeight = CONFIG.GRID_ROWS * CONFIG.GRID_SIZE;
        const mapOffsetX = (gameAreaWidth - mapWidth) / 2;
        const mapOffsetY = gameAreaTop + (gameAreaHeight - mapHeight) / 2;
        
        // 출발 지점 (1, 8) - 좌측 하단
        const startCol = CONFIG.START_POS.x;
        const startRow = CONFIG.START_POS.y;
        waypoints.push({
            x: mapOffsetX + startCol * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2 - 32,
            y: mapOffsetY + startRow * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2
        });
        
        // 경로 타일을 따라 웨이포인트 생성
        const pathTiles = [];
        for (let row = 0; row < CONFIG.GRID_ROWS; row++) {
            for (let col = 0; col < CONFIG.GRID_COLS; col++) {
                if (CONFIG.PATH_MAP[row][col] === 1) {
                    pathTiles.push({row: row, col: col});
                }
            }
        }
        
        // 경로 추적: 시작점에서 끝점까지
        const visited = new Set();
        let currentTile = {row: startRow, col: startCol};
        let lastDirection = null;
        let lastPathTile = null; // 경로의 마지막 타일 저장
        
        while (currentTile) {
            const key = `${currentTile.row}_${currentTile.col}`;
            if (visited.has(key)) break;
            visited.add(key);
            lastPathTile = currentTile; // 마지막 경로 타일 업데이트
            
            const centerX = mapOffsetX + currentTile.col * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2;
            const centerY = mapOffsetY + currentTile.row * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2;
            
            waypoints.push({x: centerX, y: centerY});
            
            // 다음 타일 찾기 (방향 우선순위)
            let nextTile = null;
            let nextDirection = null;
            
            const directionPriority = [];
            if (lastDirection === 'up') {
                directionPriority.push(
                    {dir: 'up', row: currentTile.row - 1, col: currentTile.col},
                    {dir: 'right', row: currentTile.row, col: currentTile.col + 1},
                    {dir: 'left', row: currentTile.row, col: currentTile.col - 1},
                    {dir: 'down', row: currentTile.row + 1, col: currentTile.col}
                );
            } else if (lastDirection === 'down') {
                directionPriority.push(
                    {dir: 'down', row: currentTile.row + 1, col: currentTile.col},
                    {dir: 'right', row: currentTile.row, col: currentTile.col + 1},
                    {dir: 'left', row: currentTile.row, col: currentTile.col - 1},
                    {dir: 'up', row: currentTile.row - 1, col: currentTile.col}
                );
            } else if (lastDirection === 'right') {
                directionPriority.push(
                    {dir: 'right', row: currentTile.row, col: currentTile.col + 1},
                    {dir: 'up', row: currentTile.row - 1, col: currentTile.col},
                    {dir: 'down', row: currentTile.row + 1, col: currentTile.col},
                    {dir: 'left', row: currentTile.row, col: currentTile.col - 1}
                );
            } else {
                // 시작점: 위쪽 우선
                directionPriority.push(
                    {dir: 'up', row: currentTile.row - 1, col: currentTile.col},
                    {dir: 'right', row: currentTile.row, col: currentTile.col + 1},
                    {dir: 'down', row: currentTile.row + 1, col: currentTile.col},
                    {dir: 'left', row: currentTile.row, col: currentTile.col - 1}
                );
            }
            
            for (const neighbor of directionPriority) {
                if (neighbor.row >= 0 && neighbor.row < CONFIG.GRID_ROWS &&
                    neighbor.col >= 0 && neighbor.col < CONFIG.GRID_COLS &&
                    CONFIG.PATH_MAP[neighbor.row][neighbor.col] === 1) {
                    const neighborKey = `${neighbor.row}_${neighbor.col}`;
                    if (!visited.has(neighborKey)) {
                        nextTile = {row: neighbor.row, col: neighbor.col};
                        nextDirection = neighbor.dir;
                        break;
                    }
                }
            }
            
            if (!nextTile) break;
            
            currentTile = nextTile;
            lastDirection = nextDirection;
        }
        
        // 도착 지점: 경로의 마지막 타일 위치에 설정
        if (lastPathTile) {
            waypoints.push({
                x: mapOffsetX + lastPathTile.col * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2 + 32,
                y: mapOffsetY + lastPathTile.row * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2
            });
        }
        
        CONFIG.WAYPOINTS = waypoints;
        
        // 경로 데이터 저장
        this.pathData = new Set();
        for (const tile of pathTiles) {
            this.pathData.add(`${tile.col}_${tile.row}`);
        }
        
        // 맵 오프셋 저장 (다른 곳에서 사용)
        this.mapOffsetX = mapOffsetX;
        this.mapOffsetY = mapOffsetY;
        
        console.log('경로 생성 완료:', CONFIG.WAYPOINTS.length, '개 웨이포인트');
        console.log('맵 오프셋:', mapOffsetX, mapOffsetY);
    }
    
    setupEventListeners() {
        // 마우스 클릭
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            const x = (e.clientX - rect.left) * scaleX;
            const y = (e.clientY - rect.top) * scaleY;
            this.ui.handleClick(x, y);
        });
        
        // 마우스 이동 (hover)
        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            const x = (e.clientX - rect.left) * scaleX;
            const y = (e.clientY - rect.top) * scaleY;
            this.ui.handleHover(x, y);
        });
        
        // 터치 시작 (태블릿)
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            const touch = e.touches[0];
            const x = (touch.clientX - rect.left) * scaleX;
            const y = (touch.clientY - rect.top) * scaleY;
            this.ui.handleClick(x, y);
        });
        
        // 터치 이동 (태블릿 hover 대체)
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            const rect = this.canvas.getBoundingClientRect();
            const scaleX = this.canvas.width / rect.width;
            const scaleY = this.canvas.height / rect.height;
            const touch = e.touches[0];
            const x = (touch.clientX - rect.left) * scaleX;
            const y = (touch.clientY - rect.top) * scaleY;
            this.ui.handleHover(x, y);
        });
        
        // 터치 종료
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
        });
        
        // 재시작 버튼
        document.getElementById('restartButton').addEventListener('click', () => {
            this.restart();
        });
        
        // 랭킹 보기 버튼
        document.getElementById('showRankingButton').addEventListener('click', () => {
            this.showFullRankings();
        });
        
        // 랭킹 모달 닫기
        document.getElementById('closeRankingButton').addEventListener('click', () => {
            document.getElementById('rankingModal').classList.add('hidden');
        });
        
        // 모달 외부 클릭 시 닫기
        document.getElementById('rankingModal').addEventListener('click', (e) => {
            if (e.target.id === 'rankingModal') {
                document.getElementById('rankingModal').classList.add('hidden');
            }
        });
        
        // 태블릿에서 스크롤 방지
        document.body.addEventListener('touchmove', (e) => {
            if (e.target === this.canvas || this.canvas.contains(e.target)) {
                e.preventDefault();
            }
        }, { passive: false });
    }
    
    animate() {
        if (this.gameOver || this.victory) return;
        
        const currentTime = performance.now();
        const deltaTime = Math.min((currentTime - this.lastTime) / 1000, 0.1);
        this.lastTime = currentTime;
        
        this.update(deltaTime);
        this.draw();
        
        requestAnimationFrame(() => this.animate());
    }
    
    update(deltaTime) {
        this.updateWave(deltaTime);
        
        this.towers.forEach(tower => {
            tower.update(deltaTime);
        });
        
        this.monsters.forEach(monster => {
            monster.update(deltaTime);
        });
        
        this.projectiles = this.projectiles.filter(projectile => {
            projectile.update(deltaTime);
            return !projectile.hit;
        });
        
        this.damageNumbers = this.damageNumbers.filter(num => {
            num.y -= 30 * deltaTime;
            num.life -= deltaTime;
            return num.life > 0;
        });
        
        this.goldEffects = this.goldEffects.filter(effect => {
            effect.y -= 20 * deltaTime;
            effect.life -= deltaTime;
            return effect.life > 0;
        });
        
        this.monsters.forEach(monster => {
            if (monster.reachedEnd) {
                this.lives--;
                if (this.lives <= 0) {
                    this.lives = 0;
                    this.endGame(false);
                }
            }
        });
        this.monsters = this.monsters.filter(m => !m.reachedEnd && m.health > 0);
        
        this.monsters = this.monsters.filter(m => {
            return m.x > -CONFIG.CULLING_DISTANCE && m.x < CONFIG.CANVAS_WIDTH + CONFIG.CULLING_DISTANCE &&
                   m.y > -CONFIG.CULLING_DISTANCE && m.y < CONFIG.CANVAS_HEIGHT + CONFIG.CULLING_DISTANCE;
        });
    }
    
    updateWave(deltaTime) {
        if (!this.waveInProgress) return;
        
        if (this.monstersSpawned >= this.monstersInWave && this.monsters.length === 0) {
            this.completeWave();
            return;
        }
        
        if (this.monstersSpawned < this.monstersInWave) {
            this.spawnTimer -= deltaTime;
            if (this.spawnTimer <= 0) {
                this.spawnNextMonster();
                this.spawnTimer = this.spawnInterval;
            }
        }
    }
    
    startWave() {
        if (this.waveInProgress) return;
        
        this.currentWave++;
        this.waveInProgress = true;
        this.monstersSpawned = 0;
        this.monstersInWave = 0;
        this.waveMonsters = this.generateWaveMonsters();
        this.monstersInWave = this.waveMonsters.length;
        this.spawnTimer = 0;
        
        if (this.currentWave > 15) {
            this.spawnInterval = 0.6;
        } else if (this.currentWave > 10) {
            this.spawnInterval = 0.8;
        } else {
            this.spawnInterval = 1.0;
        }
    }
    
    generateWaveMonsters() {
        const monsters = [];
        
        // 보스 체크
        if (this.currentWave === 10) {
            monsters.push({type: 'TRASH_GOLEM', isBoss: true});
        } else if (this.currentWave === 20) {
            monsters.push({type: 'SMOG_DRAGON', isBoss: true});
        } else if (this.currentWave === 30) {
            monsters.push({type: 'PLASTIC_OCEAN_TITAN', isBoss: true});
        } else {
            // 난이도 조정: 10라운드까지 쉽게, 그 이후 어렵게, 20라운드 이후 확실히 어렵게
            let baseCount;
            if (this.currentWave <= 5) {
                // 1-5 웨이브: 몬스터 수 줄이기
                baseCount = Math.floor(5 + this.currentWave * 0.8);
            } else if (this.currentWave <= 10) {
                // 6-10 웨이브: 쉽게 (기본 수준)
                baseCount = Math.floor(9 + (this.currentWave - 5) * 1.0);
            } else if (this.currentWave <= 20) {
                // 11-20 웨이브: 어려움 시작 (몬스터 수 증가)
                baseCount = Math.floor(18 + (this.currentWave - 10) * 2.5);
            } else {
                // 21-30 웨이브: 확실히 어려움 (많은 몬스터)
                baseCount = Math.floor(43 + (this.currentWave - 20) * 5);
            }
            
            const availableTypes = Object.keys(CONFIG.MONSTERS).filter(type => {
                const config = CONFIG.MONSTERS[type];
                return this.currentWave >= config.waves[0] && this.currentWave <= config.waves[1];
            });
            
            if (availableTypes.length === 0) {
                availableTypes.push('PLASTIC_BAG');
            }
            
            for (let i = 0; i < baseCount; i++) {
                const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
                if (type) {
                    monsters.push({type: type, isBoss: false});
                }
            }
            
            // 15웨이브 이후 강한 몬스터 추가
            if (this.currentWave >= 15) {
                const strongTypes = availableTypes.filter(type => {
                    const config = CONFIG.MONSTERS[type];
                    return config.health >= 300;
                });
                
                if (strongTypes.length > 0) {
                    let extraCount;
                    if (this.currentWave >= 20) {
                        extraCount = Math.floor(baseCount * 0.6);  // 20웨이브 이후는 60% 추가
                    } else {
                        extraCount = Math.floor(baseCount * 0.4);  // 15-19웨이브는 40% 추가
                    }
                    for (let i = 0; i < extraCount; i++) {
                        const type = strongTypes[Math.floor(Math.random() * strongTypes.length)];
                        monsters.push({type: type, isBoss: false});
                    }
                }
            }
        }
        
        return monsters;
    }
    
    spawnNextMonster() {
        if (this.waveMonsters.length === 0) return;
        
        const monsterData = this.waveMonsters.shift();
        const monster = new Monster(monsterData.type, this);
        
        if (this.currentWave > 15) {
            this.spawnInterval = 0.6;
        } else if (this.currentWave > 10) {
            this.spawnInterval = 0.8;
        } else {
            this.spawnInterval = 1.0;
        }
        
        this.monsters.push(monster);
        this.monstersSpawned++;
    }
    
    completeWave() {
        this.waveInProgress = false;
        
        // 난이도 상향: 웨이브 보너스 감소
        let bonusMultiplier = CONFIG.WAVE_BONUS_MULTIPLIER;
        if (this.currentWave > 20) {
            bonusMultiplier = CONFIG.WAVE_BONUS_MULTIPLIER * 1.2;  // 감소
        } else if (this.currentWave > 10) {
            bonusMultiplier = CONFIG.WAVE_BONUS_MULTIPLIER * 1.0;  // 감소
        } else {
            bonusMultiplier = CONFIG.WAVE_BONUS_MULTIPLIER * 0.9;  // 초반도 감소
        }
        
        const bonus = Math.floor(this.currentWave * bonusMultiplier);
        this.gold += bonus;
        
        const waveBonus = this.currentWave * 80;  // 점수 보너스도 감소
        this.score += waveBonus;
        
        if (this.currentWave >= this.maxWaves) {
            this.endGame(true);
        }
    }
    
    async endGame(victory) {
        this.gameOver = true;
        this.victory = victory;
        this.waveInProgress = false;
        
        const finalScore = this.calculateFinalScore();
        this.score = finalScore;
        
        // 랭킹 저장
        await this.ranking.saveScore(finalScore, null, this.currentWave, this.monstersKilled);
        
        const overlay = document.getElementById('gameOverScreen');
        const title = document.getElementById('gameOverTitle');
        const message = document.getElementById('gameOverMessage');
        
        overlay.classList.remove('hidden');
        if (victory) {
            title.textContent = '승리!';
            title.style.color = '#2ecc71';
            message.innerHTML = `모든 웨이브를 클리어했습니다!<br>
                최종 점수: ${finalScore.toLocaleString()}점<br>
                처치한 몬스터: ${this.monstersKilled}마리`;
        } else {
            title.textContent = '게임 오버';
            title.style.color = '#e74c3c';
            message.innerHTML = `웨이브 ${this.currentWave}에서 실패했습니다.<br>
                최종 점수: ${finalScore.toLocaleString()}점<br>
                처치한 몬스터: ${this.monstersKilled}마리`;
        }
        
        // 랭킹 표시
        this.displayRankings();
    }
    
    async displayRankings() {
        const rankingList = document.getElementById('rankingList');
        const rankings = await this.ranking.getRankings(5);
        
        if (rankings.length === 0) {
            rankingList.innerHTML = '<p class="no-ranking">아직 랭킹이 없습니다.</p>';
            return;
        }
        
        // 현재 점수와 가장 최근 timestamp 찾기
        const currentTimestamp = Date.now() - 1000; // 1초 전까지의 기록을 현재 기록으로 간주
        let html = '<ol class="ranking-top5">';
        rankings.forEach((rank, index) => {
            // 현재 점수와 일치하고 최근 기록인지 확인
            const isCurrent = rank.score === this.score && rank.timestamp >= currentTimestamp;
            html += `
                <li class="${isCurrent ? 'current-rank' : ''}">
                    <span class="rank-number">${index + 1}</span>
                    <span class="rank-name">${rank.playerName}</span>
                    <span class="rank-score">${rank.score.toLocaleString()}점</span>
                </li>
            `;
        });
        html += '</ol>';
        rankingList.innerHTML = html;
    }
    
    async showFullRankings() {
        const modal = document.getElementById('rankingModal');
        const rankingList = document.getElementById('fullRankingList');
        
        modal.classList.remove('hidden');
        rankingList.innerHTML = '<p>랭킹을 불러오는 중...</p>';
        
        const rankings = await this.ranking.getRankings(20);
        
        if (rankings.length === 0) {
            rankingList.innerHTML = '<p class="no-ranking">아직 랭킹이 없습니다.</p>';
            return;
        }
        
        let html = '<ol class="full-ranking">';
        rankings.forEach((rank, index) => {
            html += `
                <li>
                    <span class="rank-number">${index + 1}</span>
                    <div class="rank-info">
                        <span class="rank-name">${rank.playerName}</span>
                        <span class="rank-details">웨이브 ${rank.wave} | 처치 ${rank.monstersKilled}마리</span>
                    </div>
                    <span class="rank-score">${rank.score.toLocaleString()}점</span>
                </li>
            `;
        });
        html += '</ol>';
        rankingList.innerHTML = html;
    }
    
    calculateFinalScore() {
        let finalScore = this.score;
        if (this.victory) {
            finalScore += 10000;
        }
        finalScore += this.lives * 100;
        finalScore += this.currentWave * 50;
        return Math.floor(finalScore);
    }
    
    restart() {
        this.gold = CONFIG.STARTING_GOLD;
        this.lives = CONFIG.STARTING_LIVES;
        this.currentWave = 0;
        this.waveInProgress = false;
        this.gameOver = false;
        this.victory = false;
        
        this.towers = [];
        this.monsters = [];
        this.projectiles = [];
        this.damageNumbers = [];
        this.goldEffects = [];
        this.score = 0;
        this.monstersKilled = 0;
        
        this.ui = new UI(this);
        
        document.getElementById('gameOverScreen').classList.add('hidden');
        
        this.lastTime = performance.now();
        this.animate();
    }
    
    addGold(amount) {
        this.gold += amount;
    }
    
    addScore(amount) {
        this.score += amount;
    }
    
    showDamageNumber(x, y, damage, isCrit) {
        this.damageNumbers.push({
            x: x,
            y: y,
            value: Math.floor(damage),
            isCrit: isCrit,
            life: 1.0
        });
    }
    
    showGoldEffect(x, y, amount) {
        this.goldEffects.push({
            x: x,
            y: y,
            amount: amount,
            life: 1.5
        });
    }
    
    draw() {
        this.drawBackground();
        
        if (this.ui.placingTowerType) {
            this.drawGrid();
        }
        
        this.towers.forEach(tower => {
            tower.draw(this.ctx);
        });
        
        this.monsters.forEach(monster => {
            monster.draw(this.ctx);
        });
        
        this.projectiles.forEach(projectile => {
            projectile.draw(this.ctx);
        });
        
        this.damageNumbers.forEach(num => {
            this.ctx.save();
            this.ctx.fillStyle = num.isCrit ? '#ff0000' : '#ffffff';
            this.ctx.font = num.isCrit ? 'bold 24px Arial' : '18px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.globalAlpha = num.life;
            this.ctx.fillText(num.value.toString(), num.x, num.y);
            this.ctx.restore();
        });
        
        this.goldEffects.forEach(effect => {
            this.ctx.save();
            this.ctx.fillStyle = '#ffd700';
            this.ctx.font = 'bold 20px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.globalAlpha = effect.life / 1.5;
            this.ctx.fillText(`+${effect.amount}G`, effect.x, effect.y);
            this.ctx.restore();
        });
        
        this.ui.draw(this.ctx);
    }
    
    drawBackground() {
        const gameAreaTop = CONFIG.TOP_BAR_HEIGHT;
        const gameAreaWidth = CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH;
        const gameAreaHeight = CONFIG.CANVAS_HEIGHT - CONFIG.TOP_BAR_HEIGHT;
        
        // 게임 영역 배경 (우측 패널 제외)
        this.ctx.fillStyle = CONFIG.COLORS.BACKGROUND;
        this.ctx.fillRect(0, gameAreaTop, gameAreaWidth, gameAreaHeight);
        
        // 맵 오프셋 계산 (우측 패널 제외하고 중앙 정렬)
        const mapWidth = CONFIG.GRID_COLS * CONFIG.GRID_SIZE;
        const mapHeight = CONFIG.GRID_ROWS * CONFIG.GRID_SIZE;
        const mapOffsetX = (gameAreaWidth - mapWidth) / 2;
        const mapOffsetY = gameAreaTop + (gameAreaHeight - mapHeight) / 2;
        
        // 맵 저장 (다른 곳에서 사용)
        if (!this.mapOffsetX) {
            this.mapOffsetX = mapOffsetX;
            this.mapOffsetY = mapOffsetY;
        }
        
        for (let row = 0; row < CONFIG.GRID_ROWS; row++) {
            for (let col = 0; col < CONFIG.GRID_COLS; col++) {
                const x = mapOffsetX + col * CONFIG.GRID_SIZE;
                const y = mapOffsetY + row * CONFIG.GRID_SIZE;
                
                if (CONFIG.PATH_MAP[row][col] === 1) {
                    this.drawPathTile(x, y);
                } else {
                    this.drawGrassTile(x, y);
                }
            }
        }
        
        if (CONFIG.WAYPOINTS && CONFIG.WAYPOINTS.length > 0) {
            const startX = CONFIG.WAYPOINTS[0].x;
            const startY = CONFIG.WAYPOINTS[0].y;
            this.drawStartMarker(startX, startY);
            
            const endX = CONFIG.WAYPOINTS[CONFIG.WAYPOINTS.length - 1].x;
            const endY = CONFIG.WAYPOINTS[CONFIG.WAYPOINTS.length - 1].y;
            this.drawEndMarker(endX, endY);
        }
    }
    
    drawPathTile(x, y) {
        const gradient = this.ctx.createLinearGradient(x, y, x + CONFIG.GRID_SIZE, y + CONFIG.GRID_SIZE);
        gradient.addColorStop(0, CONFIG.COLORS.PATH);
        gradient.addColorStop(1, CONFIG.COLORS.PATH_DARK);
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x, y, CONFIG.GRID_SIZE, CONFIG.GRID_SIZE);
        
        this.ctx.strokeStyle = '#c49464';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(x + 1, y + 1, CONFIG.GRID_SIZE - 2, CONFIG.GRID_SIZE - 2);
    }
    
    drawGrassTile(x, y) {
        const gradient = this.ctx.createLinearGradient(x, y, x + CONFIG.GRID_SIZE, y + CONFIG.GRID_SIZE);
        gradient.addColorStop(0, CONFIG.COLORS.GRASS_LIGHT);
        gradient.addColorStop(1, CONFIG.COLORS.GRASS_DARK);
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(x, y, CONFIG.GRID_SIZE, CONFIG.GRID_SIZE);
    }
    
    drawStartMarker(x, y) {
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.fillStyle = '#ff0000';
        this.ctx.beginPath();
        this.ctx.moveTo(-20, 0);
        this.ctx.lineTo(0, -15);
        this.ctx.lineTo(20, 0);
        this.ctx.lineTo(0, 15);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.strokeStyle = '#ffffff';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('시작', 0, -25);
        this.ctx.restore();
    }
    
    drawEndMarker(x, y) {
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.strokeStyle = '#00ff00';
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 20, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, 15, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.fillStyle = '#ffffff';
        this.ctx.font = 'bold 12px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('목표', 0, -30);
        this.ctx.restore();
    }
    
    drawGrid() {
        this.ctx.strokeStyle = CONFIG.COLORS.GRID;
        this.ctx.lineWidth = 1;
        
        const gameAreaTop = CONFIG.TOP_BAR_HEIGHT;
        const gameAreaWidth = CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH;
        const gameAreaHeight = CONFIG.CANVAS_HEIGHT - CONFIG.TOP_BAR_HEIGHT;
        const mapWidth = CONFIG.GRID_COLS * CONFIG.GRID_SIZE;
        const mapHeight = CONFIG.GRID_ROWS * CONFIG.GRID_SIZE;
        const mapOffsetX = (gameAreaWidth - mapWidth) / 2;
        const mapOffsetY = gameAreaTop + (gameAreaHeight - mapHeight) / 2;
        
        const gridStartX = mapOffsetX;
        const gridEndX = mapOffsetX + mapWidth;
        const gridStartY = mapOffsetY;
        const gridEndY = mapOffsetY + mapHeight;
        
        for (let x = gridStartX; x <= gridEndX; x += CONFIG.GRID_SIZE) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, gridStartY);
            this.ctx.lineTo(x, gridEndY);
            this.ctx.stroke();
        }
        
        for (let y = gridStartY; y <= gridEndY; y += CONFIG.GRID_SIZE) {
            this.ctx.beginPath();
            this.ctx.moveTo(gridStartX, y);
            this.ctx.lineTo(gridEndX, y);
            this.ctx.stroke();
        }
    }
}

// 게임 시작
let game;
window.addEventListener('load', async () => {
    await imageLoader.loadAll();
    game = new Game();
});

