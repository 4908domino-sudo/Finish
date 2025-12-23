// 게임 설정값
const CONFIG = {
    // 캔버스 크기
    CANVAS_WIDTH: 1280,
    CANVAS_HEIGHT: 720,
    TOP_BAR_HEIGHT: 80,
    BOTTOM_PANEL_HEIGHT: 0,  // 하단 패널 제거
    RIGHT_PANEL_WIDTH: 100,   // 우측 패널 너비
    
    // 그리드 설정 (20x10)
    // 게임 영역: 720 - 80(상단) - 120(하단) = 520px
    // 10행에 맞추기: 520 / 10 = 52px
    // 20열에 맞추기: 1280 / 20 = 64px
    // 중앙 정렬을 위해 52px 사용
    GRID_SIZE: 52,
    GRID_COLS: 20, // 가로 20칸
    GRID_ROWS: 10,  // 세로 10칸
    
    // 경로 타일 맵 (0: 잔디, 1: 경로/모래)
    // 출발: (1, 8), 도착: (18, 1)
    // S자 경로: 위로 -> 오른쪽 -> 아래 -> 오른쪽 -> 위로
    PATH_MAP: [
        // row 0 (y=0, 맨 위)
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1], // 18,19가 경로
        // row 1 (y=1)
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0], // 18이 경로 (도착지)
        // row 2 (y=2)
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0],
        // row 3 (y=3)
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0],
        // row 4 (y=4)
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0],
        // row 5 (y=5, 중앙)
        [0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,0], // 10~18이 경로
        // row 6 (y=6)
        [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0],
        // row 7 (y=7)
        [0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0],
        // row 8 (y=8)
        [0,1,1,1,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0,0], // 1~10이 경로 (출발지 1,8)
        // row 9 (y=9, 맨 아래)
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
    ],
    
    // 출발/도착 좌표
    START_POS: {x: 1, y: 8}, // 그리드 좌표
    END_POS: {x: 18, y: 1},   // 그리드 좌표
    
    // 경로 웨이포인트 (게임 시작 시 자동 생성)
    WAYPOINTS: [],
    
    // 색상
    COLORS: {
        BACKGROUND: '#1a2332',
        GRASS: '#4a7c59',        // 잔디
        GRASS_LIGHT: '#5a9d6e',
        GRASS_DARK: '#3d6b4a',
        PATH: '#d4a574',         // 모래 (경로)
        PATH_DARK: '#c49464',
        GRID: 'rgba(255, 255, 255, 0.1)',
        PLACEABLE: 'rgba(76, 175, 80, 0.3)',
        NOT_PLACEABLE: 'rgba(244, 67, 54, 0.25)',
        UI_PANEL: 'rgba(15, 23, 42, 0.95)',
        UI_TEXT: '#e2e8f0',
        HEALTH_BAR: '#ef4444',
        HEALTH_BAR_BG: 'rgba(0, 0, 0, 0.5)'
    },
    
    // 플레이어 초기값
    STARTING_GOLD: 500,
    STARTING_LIVES: 20,
    WAVE_BONUS_MULTIPLIER: 35,  // 난이도 상향: 웨이브 보너스 감소
    
    // 타워 설정 (초등학생용으로 간단하게)
    TOWERS: {
        SLIME_SHOOTER: {
            name: '점액 달팽이',
            description: '기본 공격 타워. 빠른 공격속도와 크리티컬로 안정적인 데미지를 제공합니다.',
            levels: [
                {cost: 60, damage: 22, range: 150, attackSpeed: 1.0, size: 60},
                {cost: 100, damage: 32, range: 180, attackSpeed: 0.9, size: 70, critChance: 0.15, critMultiplier: 2},
                {cost: 150, damage: 54, range: 200, attackSpeed: 0.7, size: 80, critChance: 0.25, critMultiplier: 2.5}
            ],
            projectileSize: 12,
            projectileColor: '#00ff00',
            projectileType: 'slime'
        },
        RAINBOW_SHELL: {
            name: '무지개 달팽이',
            description: '둔화 효과로 몬스터의 이동속도를 감소시킵니다. 주변 몬스터에게도 둔화가 적용됩니다.',
            levels: [
                {cost: 150, damage: 32, range: 120, attackSpeed: 1.5, size: 60, slowDuration: 2, slowAmount: 0.2, slowRadius: 52},
                {cost: 150, damage: 48, range: 140, attackSpeed: 1.3, size: 70, slowDuration: 2, slowAmount: 0.3, slowRadius: 52},
                {cost: 220, damage: 76, range: 160, attackSpeed: 1.1, size: 80, slowDuration: 2, slowAmount: 0.4, slowRadius: 52}
            ],
            projectileSize: {width: 8, height: 25},
            projectileType: 'rainbow'
        },
        BATTERING_RAM: {
            name: '돌격 달팽이',
            description: '스플래시 데미지로 여러 몬스터를 동시에 공격합니다.',
            levels: [
                {cost: 180, damage: 25, range: 140, attackSpeed: 2.5, size: 60, splashRadius: 50, splashDamage: 0.6},
                {cost: 160, damage: 35, range: 160, attackSpeed: 2.2, size: 70, splashRadius: 60, splashDamage: 0.7},
                {cost: 250, damage: 50, range: 180, attackSpeed: 2.0, size: 80, splashRadius: 70, splashDamage: 0.8}
            ],
            projectileSize: 20,
            projectileType: 'shockwave'
        },
        POISON_MUSHROOM: {
            name: '독버섯 달팽이',
            description: '10초 동안 초당 독 데미지를 입힙니다. 중첩이 가능합니다.',
            levels: [
                {cost: 110, damage: 13, range: 130, attackSpeed: 1.0, size: 60, poisonDamage: 6, poisonDuration: 10, poisonStacks: 5},
                {cost: 100, damage: 22, range: 150, attackSpeed: 0.9, size: 70, poisonDamage: 9, poisonDuration: 10, poisonStacks: 5},
                {cost: 170, damage: 36, range: 170, attackSpeed: 0.7, size: 80, poisonDamage: 14, poisonDuration: 10, poisonStacks: 5}
            ],
            projectileSize: 10,
            cloudRadius: 40,
            projectileType: 'spore'
        },
        TELESCOPE_SNIPER: {
            name: '레이져 달팽이',
            description: '긴 사정거리와 경직 효과. 체력이 높은 몬스터를 우선 공격합니다.',
            levels: [
                {cost: 220, damage: 83, range: 300, attackSpeed: 3.0, size: 60, targetPriority: 'highestHP', stunChance: 1.0, stunDuration: 0.5},
                {cost: 200, damage: 133, range: 350, attackSpeed: 2.7, size: 70, armorPenetration: 0.3, executeChance: 0.15, executeThreshold: 0.3, stunChance: 1.0, stunDuration: 0.7},
                {cost: 320, damage: 200, range: 400, attackSpeed: 2.2, size: 80, armorPenetration: 0.5, executeChance: 0.3, executeThreshold: 0.4, stunChance: 1.0, stunDuration: 1.0}
            ],
            laserWidth: 4,
            laserLength: 400,
            projectileType: 'laser'
        }
    },
    
    // 몬스터 설정 (10종)
    MONSTERS: {
        PLASTIC_BAG: {
            name: '비닐',
            health: 80,
            speed: 60,
            gold: 10,
            armor: 0,
            size: {width: 40, height: 45},
            waves: [1, 30]
        },
        SODA_CAN: {
            name: '캔',
            health: 150,
            speed: 70,
            gold: 15,
            armor: 5,
            size: {width: 30, height: 45},
            waves: [2, 30]
        },
        PAPER_CUP: {
            name: '종이컵',
            health: 200,
            speed: 80,
            gold: 20,
            armor: 8,
            size: {width: 35, height: 50},
            waves: [3, 30]
        },
        OLD_TIRE: {
            name: '타이어',
            health: 400,
            speed: 45,
            gold: 30,
            armor: 20,
            size: {width: 65, height: 65},
            waves: [5, 30]
        },
        BROKEN_GLASS: {
            name: '깨진병',
            health: 180,
            speed: 65,
            gold: 25,
            armor: 5,
            size: {width: 45, height: 55},
            waves: [6, 30]
        },
        DEAD_BATTERY: {
            name: '건전지',
            health: 250,
            speed: 85,
            gold: 35,
            armor: 0,
            size: {width: 40, height: 60},
            waves: [8, 30]
        },
        REFRIGERATOR: {
            name: '냉장고',
            health: 800,
            speed: 35,
            gold: 50,
            armor: 40,
            size: {width: 80, height: 90},
            waves: [12, 30]
        },
        POLLUTED_WATER: {
            name: '요염된물',
            health: 350,
            speed: 60,
            gold: 60,
            armor: 12,
            size: {width: 55, height: 70},
            waves: [15, 30]
        },
        FLYING_BALLOON: {
            name: '풍선',
            health: 600,
            speed: 100,
            gold: 70,
            armor: 15,
            size: {width: 50, height: 70},
            waves: [18, 30]
        },
        WASTE_OIL_DRUM: {
            name: '드럼통',
            health: 500,
            speed: 70,
            gold: 80,
            armor: 10,
            size: {width: 60, height: 75},
            waves: [20, 30]
        }
    },
    
    // 보스 설정 (3종) - 상태이상 면역
    BOSSES: {
        TRASH_GOLEM: {
            name: '쓰레기 골렘',
            health: 3000,
            speed: 35,
            gold: 250,  // 난이도 상향: 골드 감소
            armor: 30,
            size: {width: 120, height: 140},
            wave: 10,
            stunImmune: true,
            slowImmune: true,
            poisonImmune: true
        },
        SMOG_DRAGON: {
            name: '스모그 드래곤',
            health: 10000,
            speed: 45,
            gold: 650,  // 난이도 상향: 골드 감소
            armor: 50,
            size: {width: 150, height: 120},
            wave: 20,
            stunImmune: true,
            slowImmune: true,
            poisonImmune: true
        },
        PLASTIC_OCEAN_TITAN: {
            name: '플라스틱 타이탄',
            health: 25000,
            speed: 40,
            gold: 1600,  // 난이도 상향: 골드 감소
            armor: 70,
            size: {width: 180, height: 200},
            wave: 30,
            stunImmune: true,
            slowImmune: true,
            poisonImmune: true
        }
    },
    
    // 성능 설정
    CULLING_DISTANCE: 100,
    MAX_MONSTERS: 100
};

