// 투사체 클래스 (기존과 동일)
class Projectile {
    constructor(x, y, target, tower, game) {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        this.target = target;
        this.tower = tower;
        this.game = game;
        this.speed = 400;
        this.hit = false;
        this.hitTargets = [];
        
        const level = tower.levels[tower.level];
        this.damage = level.damage;
        this.type = tower.type;
        this.size = tower.config.projectileSize || (typeof tower.config.projectileSize === 'object' ? tower.config.projectileSize.width : 10);
        this.color = tower.config.projectileColor || '#ffffff';
        this.pierce = level.pierce || 0;
        this.splashRadius = level.splashRadius || 0;
        this.splashDamage = level.splashDamage || 0;
        this.stunChance = level.stunChance || 0;
        this.stunDuration = level.stunDuration || 0;
        this.slowAmount = level.slowAmount || 0;
        this.slowDuration = level.slowDuration || 0;
        this.slowRadius = level.slowRadius || 0;
        this.poisonDamage = level.poisonDamage || 0;
        this.poisonDuration = level.poisonDuration || 0;
        this.burnDamage = level.burnDamage || 0;
        this.burnDuration = level.burnDuration || 0;
        this.armorPenetration = level.armorPenetration || 0;
        this.critChance = level.critChance || 0;
        this.critMultiplier = level.critMultiplier || 2;
        
        if (this.type === 'TELESCOPE_SNIPER') {
            this.length = level.range;
            this.angle = Math.atan2(target.y - y, target.x - x);
        }
        
        this.trail = [];
        this.maxTrailLength = 5;
    }
    
    update(deltaTime) {
        if (this.hit) return;
        
        this.trail.push({x: this.x, y: this.y, life: 1.0});
        if (this.trail.length > this.maxTrailLength) {
            this.trail.shift();
        }
        this.trail.forEach(p => p.life -= deltaTime * 2);
        this.trail = this.trail.filter(p => p.life > 0);
        
        if (this.type === 'TELESCOPE_SNIPER') {
            if (!this.hit && this.target && !this.target.reachedEnd) {
                this.hitTarget(this.target);
                // 관통 효과 제거 - 단일 타겟 공격만
                this.hit = true;
            } else {
                this.hit = true;
            }
            return;
        }
        
        if (!this.target || this.target.health <= 0 || this.target.reachedEnd) {
            this.hit = true;
            return;
        }
        
        const dx = this.target.x - this.x;
        const dy = this.target.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 5) {
            this.hitTarget(this.target);
        } else {
            const moveDistance = this.speed * deltaTime;
            this.x += (dx / distance) * moveDistance;
            this.y += (dy / distance) * moveDistance;
        }
        
        if (this.x < -100 || this.x > CONFIG.CANVAS_WIDTH + 100 ||
            this.y < -100 || this.y > CONFIG.CANVAS_HEIGHT + 100) {
            this.hit = true;
        }
    }
    
    findPierceTargets() {
        const level = this.tower.levels[this.tower.level];
        let pierced = 0;
        
        this.game.monsters.forEach(monster => {
            if (pierced >= this.pierce) return;
            if (monster.health <= 0) return;
            if (monster.reachedEnd) return;
            if (this.hitTargets.includes(monster)) return;
            
            const dx = monster.x - this.x;
            const dy = monster.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            const angle = Math.atan2(dy, dx);
            const angleDiff = Math.abs(angle - this.angle);
            if (angleDiff < Math.PI / 6 && dist < this.length) {
                this.hitTarget(monster);
                pierced++;
            }
        });
    }
    
    hitTarget(target) {
        if (this.hitTargets.includes(target)) return;
        if (this.hit && this.pierce === 0) return;
        
        this.hitTargets.push(target);
        
        const level = this.tower.levels[this.tower.level];
        if (level.executeChance && !target.isBoss()) {
            const healthPercent = target.health / target.maxHealth;
            if (healthPercent <= level.executeThreshold && Math.random() < level.executeChance) {
                target.health = 0;
                this.game.showDamageNumber(target.x, target.y, target.maxHealth, true);
                return;
            }
        }
        
        if (target.config.dodgeChance && Math.random() < target.config.dodgeChance) {
            return;
        }
        
        let finalDamage = this.damage;
        let isCrit = false;
        if (this.critChance > 0 && Math.random() < this.critChance) {
            finalDamage *= this.critMultiplier;
            isCrit = true;
        }
        
        if (this.armorPenetration > 0) {
            const armorDamage = target.armor * this.armorPenetration;
            finalDamage += armorDamage;
        }
        
        target.takeDamage(finalDamage, true);
        this.game.showDamageNumber(target.x, target.y, finalDamage, isCrit);
        
        if (this.splashRadius > 0) {
            this.applySplashDamage(target.x, target.y);
        }
        
        // 레이져 달팽이는 100% 경직 효과
        if (this.type === 'TELESCOPE_SNIPER' && this.stunChance >= 1.0) {
            target.applyStun(this.stunDuration);
        } else if (this.stunChance > 0 && Math.random() < this.stunChance) {
            target.applyStun(this.stunDuration);
        }
        
        if (this.slowAmount > 0) {
            target.applySlow(this.slowAmount, this.slowDuration);
        }
        
        // 무지개 달팽이는 범위 내 둔화 효과 적용
        if (this.type === 'RAINBOW_SHELL' && this.slowRadius > 0) {
            this.applySlowArea(target.x, target.y);
        }
        
        if (this.poisonDamage > 0) {
            const maxStacks = level.poisonStacks || 1;
            target.applyPoison(this.poisonDamage, this.poisonDuration, maxStacks);
        }
        
        if (this.burnDamage > 0) {
            target.applyBurn(this.burnDamage, this.burnDuration);
        }
        
        if (!this.pierce || this.pierce === 0) {
            this.hit = true;
        }
    }
    
    applySplashDamage(centerX, centerY) {
        this.game.monsters.forEach(monster => {
            if (monster.health <= 0) return;
            if (monster.reachedEnd) return;
            if (this.hitTargets.includes(monster)) return;
            
            const dx = monster.x - centerX;
            const dy = monster.y - centerY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist <= this.splashRadius) {
                const splashDmg = this.damage * this.splashDamage;
                monster.takeDamage(splashDmg, true);
                this.game.showDamageNumber(monster.x, monster.y, splashDmg, false);
                
                if (this.slowAmount > 0) {
                    monster.applySlow(this.slowAmount, this.slowDuration);
                }
            }
        });
    }
    
    applySlowArea(centerX, centerY) {
        this.game.monsters.forEach(monster => {
            if (monster.health <= 0) return;
            if (monster.reachedEnd) return;
            
            const dx = monster.x - centerX;
            const dy = monster.y - centerY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist <= this.slowRadius) {
                // 둔화 효과는 중첩 안되고 가장 높은 것만 적용 (monster.applySlow에서 Math.max로 처리됨)
                monster.applySlow(this.slowAmount, this.slowDuration);
            }
        });
    }
    
    draw(ctx) {
        if (this.hit) return;
        
        if (this.type === 'TELESCOPE_SNIPER') {
            ctx.save();
            ctx.strokeStyle = '#ff00ff';
            ctx.lineWidth = (this.tower.config && this.tower.config.laserWidth) ? this.tower.config.laserWidth : 4;
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#ff00ff';
            ctx.beginPath();
            ctx.moveTo(this.startX, this.startY);
            ctx.lineTo(
                this.startX + Math.cos(this.angle) * this.length,
                this.startY + Math.sin(this.angle) * this.length
            );
            ctx.stroke();
            ctx.restore();
        } else if (this.type === 'RAINBOW_SHELL') {
            ctx.save();
            const gradient = ctx.createLinearGradient(this.startX, this.startY, this.x, this.y);
            gradient.addColorStop(0, '#ff0000');
            gradient.addColorStop(0.2, '#ff7f00');
            gradient.addColorStop(0.4, '#ffff00');
            gradient.addColorStop(0.6, '#00ff00');
            gradient.addColorStop(0.8, '#0000ff');
            gradient.addColorStop(1, '#8b00ff');
            ctx.strokeStyle = gradient;
            const projSize = this.tower.config.projectileSize;
            ctx.lineWidth = (projSize && projSize.width) ? projSize.width : 8;
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(this.startX, this.startY);
            ctx.lineTo(this.x, this.y);
            ctx.stroke();
            ctx.restore();
        } else if (this.type === 'BATTERING_RAM') {
            ctx.save();
            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 3;
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#ffff00';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        } else if (this.type === 'POISON_MUSHROOM') {
            ctx.save();
            ctx.fillStyle = '#8b00ff';
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#8b00ff';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else {
            ctx.save();
            ctx.fillStyle = this.color;
            ctx.shadowBlur = 5;
            ctx.shadowColor = this.color;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        
        if (this.trail.length > 1) {
            ctx.save();
            ctx.strokeStyle = this.color;
            ctx.lineWidth = 2;
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            for (let i = 1; i < this.trail.length; i++) {
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
            }
            ctx.stroke();
            ctx.restore();
        }
    }
}

