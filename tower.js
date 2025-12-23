// 타워 클래스
class Tower {
    constructor(type, x, y, game) {
        this.type = type;
        this.config = CONFIG.TOWERS[type];
        this.x = x;
        this.y = y;
        this.game = game;
        this.level = 0;
        this.levels = this.config.levels;
        this.range = this.levels[0].range;
        this.attackCooldown = 0;
        this.target = null;
        this.selected = false;
        this.debuffAmount = 0;
        this.size = this.levels[0].size;
        this.animationFrame = 0;
        this.attackAnimation = 0;
    }
    
    update(deltaTime) {
        if (this.attackCooldown > 0) {
            this.attackCooldown -= deltaTime;
        }
        
        this.animationFrame += deltaTime * 3;
        if (this.attackAnimation > 0) {
            this.attackAnimation -= deltaTime * 5;
        }
        
        this.findTarget();
        
        if (this.target && this.attackCooldown <= 0) {
            this.attack();
        }
    }
    
    findTarget() {
        if (this.target && (this.target.health <= 0 || this.target.reachedEnd || this.getDistanceTo(this.target) > this.range)) {
            this.target = null;
        }
        
        if (this.target) return;
        
        let bestTarget = null;
        let bestScore = -1;
        const level = this.levels[this.level];
        
        this.game.monsters.forEach(monster => {
            if (monster.health <= 0) return;
            if (monster.reachedEnd) return;
            if (monster.effects && monster.effects.invisible && monster.effects.invisible.active) return;
            if (this.getDistanceTo(monster) > this.range) return;
            
            let score = 0;
            if (level.targetPriority === 'highestHP') {
                score = monster.health;
            } else {
                score = 1000 - this.getDistanceTo(monster);
            }
            
            if (score > bestScore) {
                bestScore = score;
                bestTarget = monster;
            }
        });
        
        this.target = bestTarget;
    }
    
    attack() {
        if (!this.target) return;
        
        const level = this.levels[this.level];
        let attackSpeed = level.attackSpeed;
        
        if (this.debuffAmount > 0) {
            attackSpeed *= (1 + this.debuffAmount);
        }
        
        this.attackCooldown = attackSpeed;
        this.attackAnimation = 1.0;
        
        const projectile = new Projectile(this.x, this.y, this.target, this, this.game);
        this.game.projectiles.push(projectile);
    }
    
    getDistanceTo(monster) {
        const dx = monster.x - this.x;
        const dy = monster.y - this.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    canPlaceAt(x, y) {
        // 맵 오프셋 계산 (우측 패널 제외)
        const gameAreaTop = CONFIG.TOP_BAR_HEIGHT;
        const gameAreaWidth = CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH;
        const gameAreaHeight = CONFIG.CANVAS_HEIGHT - CONFIG.TOP_BAR_HEIGHT;
        const mapWidth = CONFIG.GRID_COLS * CONFIG.GRID_SIZE;
        const mapHeight = CONFIG.GRID_ROWS * CONFIG.GRID_SIZE;
        const mapOffsetX = (gameAreaWidth - mapWidth) / 2;
        const mapOffsetY = gameAreaTop + (gameAreaHeight - mapHeight) / 2;
        
        // 맵 영역 밖인지 체크
        if (x < mapOffsetX || x >= mapOffsetX + mapWidth || 
            y < mapOffsetY || y >= mapOffsetY + mapHeight) {
            return false;
        }
        
        // 그리드 좌표로 변환
        const gridCol = Math.floor((x - mapOffsetX) / CONFIG.GRID_SIZE);
        const gridRow = Math.floor((y - mapOffsetY) / CONFIG.GRID_SIZE);
        
        // 경계 체크
        if (gridRow < 0 || gridRow >= CONFIG.GRID_ROWS || gridCol < 0 || gridCol >= CONFIG.GRID_COLS) {
            return false;
        }
        
        // 경로 타일인지 체크 (경로 타일 자체에는 배치 불가)
        if (CONFIG.PATH_MAP[gridRow][gridCol] === 1) {
            return false;
        }
        
        // 다른 타워와 겹치는지 체크
        for (const tower of this.game.towers) {
            if (tower === this) continue;
            const dx = tower.x - x;
            const dy = tower.y - y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < Math.max(this.size, tower.size) * 0.6) {
                return false;
            }
        }
        
        return true;
    }
    
    canUpgrade() {
        return this.level < this.levels.length - 1;
    }
    
    getUpgradeCost() {
        if (!this.canUpgrade()) return 0;
        return this.levels[this.level + 1].cost;
    }
    
    upgrade() {
        if (!this.canUpgrade()) return false;
        this.level++;
        const level = this.levels[this.level];
        this.range = level.range;
        this.size = level.size;
        return true;
    }
    
    getSellPrice() {
        let total = 0;
        for (let i = 0; i <= this.level; i++) {
            total += this.levels[i].cost;
        }
        return Math.floor(total * 0.7);
    }
    
    draw(ctx) {
        const level = this.levels[this.level];
        const size = this.size;
        
        // 타워 이미지 그리기
        const imgName = `TOWER_${this.type}`;
        const img = imageLoader.get(imgName);
        
        if (img) {
            ctx.save();
            ctx.translate(this.x, this.y);
            if (this.attackAnimation > 0) {
                ctx.scale(1 + this.attackAnimation * 0.2, 1 + this.attackAnimation * 0.2);
            }
            ctx.drawImage(img, -size/2, -size/2, size, size);
            ctx.restore();
        } else {
            // 이미지가 없으면 기본 도형으로 그리기
            ctx.fillStyle = '#60a5fa';
            ctx.beginPath();
            ctx.arc(this.x, this.y, size/2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // 레벨 표시
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(`Lv${this.level + 1}`, this.x, this.y + size/2 + 15);
        
        // 선택 시 범위 표시
        if (this.selected) {
            ctx.strokeStyle = 'rgba(102, 126, 234, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
            ctx.stroke();
            
            ctx.strokeStyle = 'rgba(102, 126, 234, 0.8)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.range, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}

