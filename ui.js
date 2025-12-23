// UI 관리 클래스 (초등학생용 간단한 UI)
class UI {
    constructor(game) {
        this.game = game;
        this.selectedTower = null;
        this.placingTowerType = null;
    }
    
    draw(ctx) {
        this.drawTopBar(ctx);
        this.drawRightPanel(ctx);
        
        if (this.selectedTower) {
            this.drawTowerInfo(ctx, this.selectedTower);
        }
        
        if (this.placingTowerType) {
            this.drawPlacingPreview(ctx);
        }
    }
    
    drawTopBar(ctx) {
        const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.TOP_BAR_HEIGHT);
        gradient.addColorStop(0, 'rgba(15, 23, 42, 0.98)');
        gradient.addColorStop(1, 'rgba(30, 41, 59, 0.95)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.TOP_BAR_HEIGHT);
        
        ctx.strokeStyle = 'rgba(102, 126, 234, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, CONFIG.TOP_BAR_HEIGHT);
        ctx.lineTo(CONFIG.CANVAS_WIDTH, CONFIG.TOP_BAR_HEIGHT);
        ctx.stroke();
        
        this.drawStatCard(ctx, 20, 15, 140, 50, '💰', this.game.gold + 'G', '#fbbf24');
        this.drawStatCard(ctx, 180, 15, 120, 50, '❤️', this.game.lives.toString(), '#ef4444');
        this.drawStatCard(ctx, 320, 15, 180, 50, '🌊', `웨이브 ${this.game.currentWave}/30`, '#3b82f6');
        this.drawStatCard(ctx, 520, 15, 140, 50, '⭐', this.game.score.toString(), '#ffd700');
        
        const buttonX = CONFIG.CANVAS_WIDTH - 220;
        const buttonY = 15;
        const buttonW = 200;
        const buttonH = 50;
        
        this.drawButton(ctx, buttonX, buttonY, buttonW, buttonH,
            this.game.waveInProgress ? '진행 중...' : '웨이브 시작',
            this.game.waveInProgress);
    }
    
    drawStatCard(ctx, x, y, w, h, icon, text, color) {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
        ctx.fillRect(x, y, w, h);
        
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);
        
        ctx.font = '28px Arial';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon, x + 12, y + h / 2);
        
        ctx.font = 'bold 18px Arial';
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(text, x + 50, y + h / 2 + 2);
    }
    
    drawButton(ctx, x, y, w, h, text, disabled) {
        if (disabled) {
            ctx.fillStyle = '#475569';
        } else {
            const gradient = ctx.createLinearGradient(x, y, x, y + h);
            gradient.addColorStop(0, '#667eea');
            gradient.addColorStop(1, '#764ba2');
            ctx.fillStyle = gradient;
        }
        
        this.roundRect(ctx, x, y, w, h, 12);
        ctx.fill();
        
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x + w / 2, y + h / 2 + 2);
    }
    
    drawRightPanel(ctx) {
        const panelX = CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH;
        const panelY = CONFIG.TOP_BAR_HEIGHT;
        const panelW = CONFIG.RIGHT_PANEL_WIDTH;
        const panelH = CONFIG.CANVAS_HEIGHT - CONFIG.TOP_BAR_HEIGHT;
        
        // 패널 배경
        const gradient = ctx.createLinearGradient(panelX, panelY, CONFIG.CANVAS_WIDTH, panelY);
        gradient.addColorStop(0, 'rgba(15, 23, 42, 0.95)');
        gradient.addColorStop(1, 'rgba(30, 41, 59, 0.98)');
        ctx.fillStyle = gradient;
        ctx.fillRect(panelX, panelY, panelW, panelH);
        
        // 좌측 테두리
        ctx.strokeStyle = 'rgba(102, 126, 234, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(panelX, panelY);
        ctx.lineTo(panelX, CONFIG.CANVAS_HEIGHT);
        ctx.stroke();
        
        const towerTypes = ['SLIME_SHOOTER', 'POISON_MUSHROOM', 'RAINBOW_SHELL', 'BATTERING_RAM', 'TELESCOPE_SNIPER'];
        const buttonSize = 70;
        const spacing = 15;
        const startY = panelY + 20;
        const buttonX = panelX + (panelW - buttonSize) / 2;
        
        towerTypes.forEach((type, index) => {
            const buttonY = startY + index * (buttonSize + spacing);
            const config = CONFIG.TOWERS[type];
            const cost = config.levels[0].cost;
            const canAfford = this.game.gold >= cost;
            const isSelected = this.placingTowerType === type;
            
            if (isSelected) {
                ctx.fillStyle = 'rgba(102, 126, 234, 0.5)';
            } else {
                ctx.fillStyle = canAfford ? 'rgba(30, 41, 59, 0.8)' : 'rgba(30, 41, 59, 0.4)';
            }
            this.roundRect(ctx, buttonX, buttonY, buttonSize, buttonSize, 10);
            ctx.fill();
            
            ctx.strokeStyle = isSelected ? '#667eea' : (canAfford ? '#94a3b8' : '#475569');
            ctx.lineWidth = 2;
            this.roundRect(ctx, buttonX, buttonY, buttonSize, buttonSize, 10);
            ctx.stroke();
            
            const img = imageLoader.get(`TOWER_${type}`);
            if (img) {
                ctx.drawImage(img, buttonX + 8, buttonY + 8, buttonSize - 16, buttonSize - 16);
            } else {
                ctx.fillStyle = canAfford ? '#60a5fa' : '#475569';
                ctx.beginPath();
                ctx.arc(buttonX + buttonSize/2, buttonY + buttonSize/2, 18, 0, Math.PI * 2);
                ctx.fill();
            }
            
            ctx.fillStyle = canAfford ? '#fbbf24' : '#ef4444';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(cost + 'G', buttonX + buttonSize/2, buttonY + buttonSize - 3);
        });
    }
    
    drawTowerInfo(ctx, tower) {
        const panelX = CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH - 280;
        const panelY = CONFIG.TOP_BAR_HEIGHT + 20;
        const panelW = 260;
        const panelH = tower.config.description ? 350 : 300;  // 설명이 있으면 패널 높이 증가
        
        ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
        this.roundRect(ctx, panelX, panelY, panelW, panelH, 15);
        ctx.fill();
        
        ctx.strokeStyle = '#667eea';
        ctx.lineWidth = 2;
        this.roundRect(ctx, panelX, panelY, panelW, panelH, 15);
        ctx.stroke();
        
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(tower.config.name, panelX + panelW/2, panelY + 30);
        
        ctx.font = '16px Arial';
        ctx.fillText(`레벨 ${tower.level + 1}/${tower.levels.length}`, panelX + panelW/2, panelY + 55);
        
        // 타워 특징 설명
        if (tower.config.description) {
            ctx.textAlign = 'center';
            ctx.font = '12px Arial';
            ctx.fillStyle = '#94a3b8';
            const descriptionLines = this.wrapText(ctx, tower.config.description, panelW - 40);
            let descY = panelY + 80;
            descriptionLines.forEach(line => {
                ctx.fillText(line, panelX + panelW/2, descY);
                descY += 16;
            });
        }
        
        const level = tower.levels[tower.level];
        let y = panelY + (tower.config.description ? 140 : 85);
        ctx.textAlign = 'left';
        ctx.font = '14px Arial';
        
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('데미지:', panelX + 20, y);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(level.damage.toString(), panelX + 100, y);
        
        y += 25;
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('사정거리:', panelX + 20, y);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(level.range + 'px', panelX + 100, y);
        
        y += 25;
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('공격속도:', panelX + 20, y);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(level.attackSpeed.toFixed(1) + '초', panelX + 100, y);
        
        // 특수 능력 표시
        y += 30;
        ctx.font = '12px Arial';
        ctx.fillStyle = '#fbbf24';
        const specials = [];
        if (level.critChance) specials.push(`크리 ${(level.critChance * 100).toFixed(0)}%`);
        if (level.splashRadius) specials.push('스플래시');
        // 레이져 달팽이는 경직, 돌격 달팽이는 둔화로 표시
        if (tower.type === 'TELESCOPE_SNIPER' && level.stunChance >= 1.0) {
            specials.push(`경직 ${(level.stunDuration * 1000).toFixed(0)}ms`);
        } else if (level.stunChance && level.stunChance < 1.0) {
            specials.push(`기절 ${(level.stunChance * 100).toFixed(0)}%`);
        }
        if (level.slowAmount && tower.type === 'BATTERING_RAM') {
            specials.push(`둔화 ${(level.slowAmount * 100).toFixed(0)}%`);
        } else if (level.slowAmount) {
            specials.push(`둔화 ${(level.slowAmount * 100).toFixed(0)}%`);
        }
        if (level.poisonDamage) specials.push('독 데미지');
        if (level.armorPenetration) specials.push('방어 관통');
        if (level.pierce) specials.push(`관통 ${level.pierce}`);
        if (specials.length > 0) {
            ctx.fillText('특수: ' + specials.join(', '), panelX + 20, y);
        }
        
        if (tower.canUpgrade()) {
            const upgradeCost = tower.getUpgradeCost();
            const canUpgrade = this.game.gold >= upgradeCost;
            y = panelY + (tower.config.description ? 235 : 180);
            
            this.drawButton(ctx, panelX + 20, y, panelW - 40, 40,
                `업그레이드 (${upgradeCost}G)`, !canUpgrade);
        }
        
        const sellPrice = tower.getSellPrice();
        y = panelY + (tower.config.description ? 285 : 230);
        this.drawButton(ctx, panelX + 20, y, panelW - 40, 40,
            `판매 (${sellPrice}G)`, false);
    }
    
    wrapText(ctx, text, maxWidth) {
        const words = text.split(' ');
        const lines = [];
        let currentLine = words[0];
        
        for (let i = 1; i < words.length; i++) {
            const word = words[i];
            const width = ctx.measureText(currentLine + ' ' + word).width;
            if (width < maxWidth) {
                currentLine += ' ' + word;
            } else {
                lines.push(currentLine);
                currentLine = word;
            }
        }
        lines.push(currentLine);
        return lines;
    }
    
    drawPlacingPreview(ctx) {
        const config = CONFIG.TOWERS[this.placingTowerType];
        const size = config.levels[0].size;
        const range = config.levels[0].range;
        
        // 맵 오프셋 계산 (우측 패널 제외)
        const gameAreaTop = CONFIG.TOP_BAR_HEIGHT;
        const gameAreaWidth = CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH;
        const gameAreaHeight = CONFIG.CANVAS_HEIGHT - CONFIG.TOP_BAR_HEIGHT;
        const mapWidth = CONFIG.GRID_COLS * CONFIG.GRID_SIZE;
        const mapHeight = CONFIG.GRID_ROWS * CONFIG.GRID_SIZE;
        const mapOffsetX = (gameAreaWidth - mapWidth) / 2;
        const mapOffsetY = gameAreaTop + (gameAreaHeight - mapHeight) / 2;
        
        const gridCol = Math.floor((this.game.mouseX - mapOffsetX) / CONFIG.GRID_SIZE);
        const gridRow = Math.floor((this.game.mouseY - mapOffsetY) / CONFIG.GRID_SIZE);
        
        const gridX = mapOffsetX + gridCol * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2;
        const gridY = mapOffsetY + gridRow * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2;
        
        const tempTower = new Tower(this.placingTowerType, gridX, gridY, this.game);
        const canPlace = tempTower.canPlaceAt(gridX, gridY);
        
        ctx.strokeStyle = canPlace ? 'rgba(76, 175, 80, 0.5)' : 'rgba(244, 67, 54, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gridX, gridY, range, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.globalAlpha = 0.6;
        const img = imageLoader.get(`TOWER_${this.placingTowerType}`);
        if (img) {
            ctx.drawImage(img, gridX - size/2, gridY - size/2, size, size);
        } else {
            ctx.fillStyle = canPlace ? '#60a5fa' : '#ef4444';
            ctx.beginPath();
            ctx.arc(gridX, gridY, size/2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;
    }
    
    handleClick(x, y) {
        if (y <= CONFIG.TOP_BAR_HEIGHT) {
            if (x >= CONFIG.CANVAS_WIDTH - 220 && x <= CONFIG.CANVAS_WIDTH - 20 &&
                y >= 15 && y <= 65) {
                if (!this.game.waveInProgress) {
                    this.game.startWave();
                }
                return;
            }
        }
        
        // 우측 패널 클릭 처리
        if (x >= CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH) {
            const towerTypes = ['SLIME_SHOOTER', 'POISON_MUSHROOM', 'RAINBOW_SHELL', 'BATTERING_RAM', 'TELESCOPE_SNIPER'];
            const buttonSize = 70;
            const spacing = 15;
            const startY = CONFIG.TOP_BAR_HEIGHT + 20;
            const buttonX = CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH + (CONFIG.RIGHT_PANEL_WIDTH - buttonSize) / 2;
            
            towerTypes.forEach((type, index) => {
                const buttonY = startY + index * (buttonSize + spacing);
                if (x >= buttonX && x <= buttonX + buttonSize &&
                    y >= buttonY && y <= buttonY + buttonSize) {
                    const cost = CONFIG.TOWERS[type].levels[0].cost;
                    if (this.game.gold >= cost) {
                        if (this.placingTowerType === type) {
                            this.placingTowerType = null;
                        } else {
                            this.placingTowerType = type;
                            this.selectedTower = null;
                        }
                    }
                    return;
                }
            });
            return;
        }
        
        if (this.selectedTower) {
            const panelX = CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH - 280;
            const panelY = CONFIG.TOP_BAR_HEIGHT + 20;
            const panelW = 260;
            const panelH = this.selectedTower.config.description ? 350 : 300;
            
            if (x >= panelX && x <= panelX + panelW &&
                y >= panelY && y <= panelY + panelH) {
                if (this.selectedTower.canUpgrade()) {
                    const upgradeY = panelY + (this.selectedTower.config.description ? 235 : 180);
                    if (x >= panelX + 20 && x <= panelX + panelW - 20 &&
                        y >= upgradeY && y <= upgradeY + 40) {
                        const cost = this.selectedTower.getUpgradeCost();
                        if (this.game.gold >= cost) {
                            this.game.gold -= cost;
                            this.selectedTower.upgrade();
                        }
                        return;
                    }
                }
                
                const sellY = panelY + (this.selectedTower.config.description ? 285 : 230);
                if (x >= panelX + 20 && x <= panelX + panelW - 20 &&
                    y >= sellY && y <= sellY + 40) {
                    const price = this.selectedTower.getSellPrice();
                    this.game.gold += price;
                    const index = this.game.towers.indexOf(this.selectedTower);
                    if (index > -1) {
                        this.game.towers.splice(index, 1);
                    }
                    this.selectedTower = null;
                    return;
                }
            }
        }
        
        if (y > CONFIG.TOP_BAR_HEIGHT && y < CONFIG.CANVAS_HEIGHT && x < CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH) {
            if (this.placingTowerType) {
                // 맵 오프셋 계산 (우측 패널 제외)
                const gameAreaTop = CONFIG.TOP_BAR_HEIGHT;
                const gameAreaWidth = CONFIG.CANVAS_WIDTH - CONFIG.RIGHT_PANEL_WIDTH;
                const gameAreaHeight = CONFIG.CANVAS_HEIGHT - CONFIG.TOP_BAR_HEIGHT;
                const mapWidth = CONFIG.GRID_COLS * CONFIG.GRID_SIZE;
                const mapHeight = CONFIG.GRID_ROWS * CONFIG.GRID_SIZE;
                const mapOffsetX = (gameAreaWidth - mapWidth) / 2;
                const mapOffsetY = gameAreaTop + (gameAreaHeight - mapHeight) / 2;
                
                const gridCol = Math.floor((x - mapOffsetX) / CONFIG.GRID_SIZE);
                const gridRow = Math.floor((y - mapOffsetY) / CONFIG.GRID_SIZE);
                
                const gridX = mapOffsetX + gridCol * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2;
                const gridY = mapOffsetY + gridRow * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2;
                
                const tempTower = new Tower(this.placingTowerType, gridX, gridY, this.game);
                if (tempTower.canPlaceAt(gridX, gridY)) {
                    const cost = CONFIG.TOWERS[this.placingTowerType].levels[0].cost;
                    if (this.game.gold >= cost) {
                        this.game.gold -= cost;
                        this.game.towers.push(tempTower);
                        this.placingTowerType = null;
                    }
                }
                return;
            }
            
            this.selectedTower = null;
            this.placingTowerType = null;
            
            for (const tower of this.game.towers) {
                const dx = x - tower.x;
                const dy = y - tower.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist <= tower.size / 2) {
                    this.selectedTower = tower;
                    tower.selected = true;
                } else {
                    tower.selected = false;
                }
            }
        }
    }
    
    handleHover(x, y) {
        this.game.mouseX = x;
        this.game.mouseY = y;
    }
    
    roundRect(ctx, x, y, w, h, radius) {
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }
}

