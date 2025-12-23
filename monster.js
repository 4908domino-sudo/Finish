// 몬스터 클래스 (기존 파일과 동일, 초등학생용으로 간소화)
class Monster {
    constructor(type, game) {
        this.type = type;
        this.config = CONFIG.MONSTERS[type] || CONFIG.BOSSES[type];
        this.game = game;
        this.isBossType = !!CONFIG.BOSSES[type];
        
        // 웨이브에 따른 난이도 조정 (10라운드까지 쉽게, 그 이후 어렵게, 20라운드 이후 확실히 어렵게)
        const currentWave = this.game ? this.game.currentWave : 1;
        let healthMultiplier = 1.0;
        let speedMultiplier = 1.0;
        let armorMultiplier = 1.0;
        let goldMultiplier = 1.0;  // 골드 획득량 조정
        
        if (currentWave <= 10) {
            // 1-10 웨이브: 쉽게 (기본값 유지)
            healthMultiplier = 1.0 + (currentWave - 1) * 0.03;
            speedMultiplier = 1.0;
            goldMultiplier = 0.85;  // 골드 15% 감소
        } else if (currentWave <= 20) {
            // 11-20 웨이브: 어려움 시작
            healthMultiplier = 1.27 + (currentWave - 10) * 0.15;  // 더 빠른 체력 증가
            speedMultiplier = 1.0 + (currentWave - 10) * 0.08;  // 속도 증가
            armorMultiplier = 1.1 + (currentWave - 10) * 0.12;  // 방어력 증가
            goldMultiplier = 0.7;  // 골드 30% 감소
        } else {
            // 21-30 웨이브: 확실히 어려움
            healthMultiplier = 2.77 + (currentWave - 20) * 0.2;  // 매우 빠른 체력 증가
            speedMultiplier = 1.8 + (currentWave - 20) * 0.1;  // 속도 크게 증가
            armorMultiplier = 2.3 + (currentWave - 20) * 0.18;  // 방어력 크게 증가
            goldMultiplier = 0.55;  // 골드 45% 감소
        }
        
        if (this.isBossType) {
            healthMultiplier = 1.0 + (currentWave - 1) * 0.02;
            speedMultiplier = 1.0;
            armorMultiplier = 1.0;
            goldMultiplier = 0.8;  // 보스 골드도 감소
        }
        
        this.maxHealth = Math.floor(this.config.health * healthMultiplier);
        this.health = this.maxHealth;
        this.speed = this.config.speed * speedMultiplier;
        this.baseSpeed = this.config.speed * speedMultiplier;
        this.gold = Math.floor(this.config.gold * goldMultiplier * (1.0 + (currentWave - 1) * 0.04));  // 골드 획득량 감소
        this.score = Math.floor(this.config.gold * goldMultiplier * (1.0 + (currentWave - 1) * 0.06));
        this.armor = Math.floor(this.config.armor * armorMultiplier);
        this.size = this.config.size;
        
        this.waypointIndex = 0;
        if (CONFIG.WAYPOINTS && CONFIG.WAYPOINTS.length > 0) {
            this.x = CONFIG.WAYPOINTS[0].x;
            this.y = CONFIG.WAYPOINTS[0].y;
            this.targetWaypoint = CONFIG.WAYPOINTS[1] || CONFIG.WAYPOINTS[0];
        } else {
            this.x = -32;
            this.y = 200;
            this.targetWaypoint = {x: 200, y: 200};
        }
        
        this.effects = {
            stunned: {active: false, duration: 0},
            slowed: {active: false, amount: 0, duration: 0},
            poisoned: {stacks: []},
            burning: {active: false, damage: 0, duration: 0},
            invisible: {active: false, duration: 0}
        };
        
        this.specialAbilities = {
            enrage: this.config.enrageThreshold ? {active: false, triggered: false} : null,
            attack: this.config.attackRange ? {cooldown: 0, range: this.config.attackRange, damage: this.config.attackDamage} : null,
            stealth: this.config.stealthCooldown ? {cooldown: this.config.stealthCooldown, duration: this.config.stealthDuration} : null,
            heal: this.config.healRadius ? {radius: this.config.healRadius, amount: this.config.healAmount} : null,
            flying: this.config.flying || false,
            debuff: this.config.debuffRadius ? {radius: this.config.debuffRadius, amount: this.config.debuffAmount} : null
        };
        
        this.bossAbilities = {
            phases: [],
            invulnerable: false,
            invulnerableDuration: 0,
            chargeCooldown: this.config.chargeCooldown ? this.config.chargeCooldown : 0,
            poisonCloud: this.config.poisonCloudCooldown ? {cooldown: this.config.poisonCloudCooldown, active: false, duration: 0} : null,
            teleportCooldown: 0,
            cloneCooldown: 0,
            finalPhaseCooldown: 0
        };
        
        this.reachedEnd = false;
        this.rotation = 0;
        this.animationFrame = 0;
    }
    
    isBoss() {
        return this.isBossType;
    }
    
    update(deltaTime) {
        this.updateEffects(deltaTime);
        this.updateSpecialAbilities(deltaTime);
        
        if (this.isBoss()) {
            this.updateBossAbilities(deltaTime);
        }
        
        // 보스는 기절 면역
        if (this.effects.stunned.active) {
            if (this.isBossType && this.config.stunImmune) {
                this.effects.stunned.active = false;
            } else if (!this.config.stunImmune) {
                return;
            }
        }
        
        if (!this.bossAbilities.invulnerable) {
            this.move(deltaTime);
        }
        
        this.animationFrame += deltaTime * 5;
        this.rotation = Math.sin(this.animationFrame) * 0.1;
        
        if (!CONFIG.WAYPOINTS || CONFIG.WAYPOINTS.length === 0 || this.waypointIndex >= CONFIG.WAYPOINTS.length - 1) {
            this.reachedEnd = true;
        }
    }
    
    updateEffects(deltaTime) {
        if (this.effects.stunned.active) {
            this.effects.stunned.duration -= deltaTime;
            if (this.effects.stunned.duration <= 0) {
                this.effects.stunned.active = false;
            }
        }
        
        if (this.effects.slowed.active) {
            this.effects.slowed.duration -= deltaTime;
            if (this.effects.slowed.duration <= 0) {
                this.effects.slowed.active = false;
                this.speed = this.baseSpeed;
            } else {
                this.speed = this.baseSpeed * (1 - this.effects.slowed.amount);
            }
        }
        
        if (this.effects.poisoned.stacks.length > 0) {
            // 보스는 독 면역
            if (this.isBossType && this.config.poisonImmune) {
                this.effects.poisoned.stacks = [];
            } else {
                let totalPoisonDamage = 0;
                this.effects.poisoned.stacks = this.effects.poisoned.stacks.filter(stack => {
                    stack.duration -= deltaTime;
                    if (stack.duration > 0) {
                        totalPoisonDamage += stack.damage * deltaTime;
                        return true;
                    }
                    return false;
                });
                
                if (totalPoisonDamage > 0 && !this.config.poisonImmune) {
                    this.takeDamage(totalPoisonDamage, false);
                }
            }
        }
        
        if (this.effects.burning.active) {
            // 보스는 화염 면역 (보스는 상태이상 면역)
            if (this.isBossType && this.config.poisonImmune) {
                this.effects.burning.active = false;
            } else {
                this.effects.burning.duration -= deltaTime;
                if (this.effects.burning.duration > 0) {
                    this.takeDamage(this.effects.burning.damage * deltaTime, false);
                } else {
                    this.effects.burning.active = false;
                }
            }
        }
        
        if (this.effects.invisible.active) {
            this.effects.invisible.duration -= deltaTime;
            if (this.effects.invisible.duration <= 0) {
                this.effects.invisible.active = false;
            }
        }
    }
    
    updateSpecialAbilities(deltaTime) {
        if (this.specialAbilities.enrage && !this.specialAbilities.enrage.triggered) {
            const healthPercent = this.health / this.maxHealth;
            if (healthPercent <= this.config.enrageThreshold) {
                this.specialAbilities.enrage.triggered = true;
                this.specialAbilities.enrage.active = true;
                this.armor += this.config.enrageArmor;
                this.baseSpeed += this.config.enrageSpeed;
                this.speed = this.baseSpeed;
            }
        }
        
        if (this.specialAbilities.attack) {
            this.specialAbilities.attack.cooldown -= deltaTime;
            if (this.specialAbilities.attack.cooldown <= 0) {
                this.attackTowers();
                this.specialAbilities.attack.cooldown = this.config.attackCooldown;
            }
        }
        
        if (this.specialAbilities.stealth) {
            this.specialAbilities.stealth.cooldown -= deltaTime;
            if (this.specialAbilities.stealth.cooldown <= 0) {
                this.effects.invisible.active = true;
                this.effects.invisible.duration = this.config.stealthDuration;
                this.specialAbilities.stealth.cooldown = this.config.stealthCooldown;
            }
        }
        
        if (this.specialAbilities.heal) {
            this.game.monsters.forEach(monster => {
                if (monster === this) return;
                const dx = monster.x - this.x;
                const dy = monster.y - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist <= this.specialAbilities.heal.radius) {
                    monster.health = Math.min(monster.maxHealth, monster.health + this.specialAbilities.heal.amount * deltaTime);
                }
            });
        }
        
        if (this.specialAbilities.debuff) {
            this.game.towers.forEach(tower => {
                const dx = tower.x - this.x;
                const dy = tower.y - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist <= this.specialAbilities.debuff.radius) {
                    tower.debuffAmount = this.specialAbilities.debuff.amount;
                }
            });
        }
    }
    
    updateBossAbilities(deltaTime) {
        // 보스 능력은 간소화 (초등학생용)
    }
    
    move(deltaTime) {
        if (!CONFIG.WAYPOINTS || CONFIG.WAYPOINTS.length === 0) {
            return;
        }
        
        if (this.waypointIndex >= CONFIG.WAYPOINTS.length - 1) {
            const endPoint = CONFIG.WAYPOINTS[CONFIG.WAYPOINTS.length - 1];
            const dx = endPoint.x - this.x;
            const dy = endPoint.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 5) {
                this.reachedEnd = true;
            } else {
                const moveDistance = this.speed * deltaTime;
                this.x += (dx / distance) * moveDistance;
                this.y += (dy / distance) * moveDistance;
            }
            return;
        }
        
        const target = CONFIG.WAYPOINTS[this.waypointIndex + 1];
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 5) {
            this.waypointIndex++;
            if (this.waypointIndex < CONFIG.WAYPOINTS.length - 1) {
                this.targetWaypoint = CONFIG.WAYPOINTS[this.waypointIndex + 1];
            }
        } else {
            const moveDistance = this.speed * deltaTime;
            this.x += (dx / distance) * moveDistance;
            this.y += (dy / distance) * moveDistance;
        }
    }
    
    takeDamage(damage, isPhysical = true) {
        if (this.effects.invisible.active && isPhysical) {
            damage *= (this.config.stealthDamageReduction || 0.5);
        }
        
        if (isPhysical && this.armor > 0) {
            damage = Math.max(1, damage - this.armor);
        }
        
        if (this.config.acidResistance && !isPhysical) {
            damage *= (1 - this.config.acidResistance);
        }
        
        this.health -= damage;
        
        if (this.health <= 0) {
            this.game.addGold(this.gold);
            this.game.showGoldEffect(this.x, this.y, this.gold);
            this.game.addScore(this.score || this.gold);
            this.game.monstersKilled++;
        }
    }
    
    applyStun(duration) {
        // 보스는 상태이상 면역
        if (this.isBossType && this.config.stunImmune) return;
        if (this.config.stunImmune || (this.config.stunResistance && Math.random() < this.config.stunResistance)) {
            return;
        }
        this.effects.stunned.active = true;
        this.effects.stunned.duration = Math.max(this.effects.stunned.duration, duration);
    }
    
    applySlow(amount, duration) {
        // 보스는 상태이상 면역
        if (this.isBossType && this.config.slowImmune) return;
        if (this.config.slowImmune) return;
        this.effects.slowed.active = true;
        this.effects.slowed.amount = Math.max(this.effects.slowed.amount, amount);
        this.effects.slowed.duration = Math.max(this.effects.slowed.duration, duration);
    }
    
    applyPoison(damage, duration, stacks) {
        // 보스는 상태이상 면역
        if (this.isBossType && this.config.poisonImmune) return;
        if (this.config.poisonImmune) return;
        const maxStacks = stacks || 1;
        if (this.effects.poisoned.stacks.length < maxStacks) {
            this.effects.poisoned.stacks.push({damage: damage, duration: duration});
        }
    }
    
    applyBurn(damage, duration) {
        this.effects.burning.active = true;
        this.effects.burning.damage = damage;
        this.effects.burning.duration = Math.max(this.effects.burning.duration, duration);
    }
    
    attackTowers() {
        this.game.towers.forEach(tower => {
            const dx = tower.x - this.x;
            const dy = tower.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= this.specialAbilities.attack.range) {
                tower.attackCooldown += 0.5;
            }
        });
    }
    
    draw(ctx) {
        if (this.reachedEnd) return;
        
        const imgName = this.isBoss() ? `BOSS_${this.type}` : `MONSTER_${this.type}`;
        const img = imageLoader.get(imgName);
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        
        if (img) {
            ctx.drawImage(img, -this.size.width/2, -this.size.height/2, this.size.width, this.size.height);
        } else {
            ctx.fillStyle = '#64748b';
            ctx.fillRect(-this.size.width/2, -this.size.height/2, this.size.width, this.size.height);
        }
        
        ctx.restore();
        
        // 체력바
        const barWidth = this.size.width;
        const barHeight = 6;
        const barX = this.x - barWidth / 2;
        const barY = this.y - this.size.height / 2 - 15;
        
        ctx.fillStyle = CONFIG.COLORS.HEALTH_BAR_BG;
        ctx.fillRect(barX, barY, barWidth, barHeight);
        
        const healthPercent = this.health / this.maxHealth;
        ctx.fillStyle = CONFIG.COLORS.HEALTH_BAR;
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight);
        
        if (this.effects.invisible.active) {
            ctx.globalAlpha = 0.5;
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 2;
            ctx.strokeRect(barX - 2, barY - 2, barWidth + 4, barHeight + 4);
            ctx.globalAlpha = 1.0;
        }
        
        // 둔화 효과 시각화 (파란색 오라)
        if (this.effects.slowed.active) {
            ctx.save();
            ctx.strokeStyle = 'rgba(100, 150, 255, 0.6)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size.width / 2 + 5, 0, Math.PI * 2);
            ctx.stroke();
            
            // 둔화 아이콘 (작은 눈송이 모양)
            ctx.fillStyle = 'rgba(100, 150, 255, 0.8)';
            ctx.font = 'bold 16px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('❄', this.x, this.y - this.size.height / 2 - 25);
            ctx.restore();
        }
        
        // 독 데미지 효과 시각화 (초록색 오라 및 독 구름)
        if (this.effects.poisoned.stacks.length > 0) {
            ctx.save();
            // 독 오라
            ctx.strokeStyle = 'rgba(0, 255, 0, 0.5)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size.width / 2 + 3, 0, Math.PI * 2);
            ctx.stroke();
            
            // 독 구름 효과 (몬스터 위에)
            const time = Date.now() / 500;
            for (let i = 0; i < this.effects.poisoned.stacks.length; i++) {
                const offsetX = Math.sin(time + i) * 3;
                const offsetY = -this.size.height / 2 - 10 - i * 5;
                ctx.fillStyle = `rgba(0, 255, 0, ${0.4 + Math.sin(time + i) * 0.2})`;
                ctx.beginPath();
                ctx.arc(this.x + offsetX, this.y + offsetY, 4, 0, Math.PI * 2);
                ctx.fill();
            }
            
            // 독 아이콘
            ctx.fillStyle = 'rgba(0, 255, 0, 0.9)';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('☠', this.x + this.size.width / 2 + 8, this.y - this.size.height / 2 - 20);
            ctx.restore();
        }
    }
}

