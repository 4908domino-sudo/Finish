// 이미지 로더 클래스
class ImageLoader {
    constructor() {
        this.images = {};
        this.loaded = false;
    }
    
    // 이미지 로드
    loadImage(name, path) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                this.images[name] = img;
                resolve(img);
            };
            img.onerror = () => {
                console.warn(`이미지 로드 실패: ${path}`);
                this.images[name] = null;
                resolve(null);
            };
            img.src = path;
        });
    }
    
    // 모든 이미지 로드
    async loadAll() {
        const imagePaths = {
            // 타워 이미지
            'TOWER_SLIME_SHOOTER': '타워/점액 달팽이.png',
            'TOWER_RAINBOW_SHELL': '타워/무지개 달팽이.png',
            'TOWER_BATTERING_RAM': '타워/돌격 달팽이.png',
            'TOWER_POISON_MUSHROOM': '타워/독버섯 달팽이.png',
            'TOWER_TELESCOPE_SNIPER': '타워/레이져 달팽이.png',
            
            // 몬스터 이미지
            'MONSTER_PLASTIC_BAG': '몬스터/비닐.png',
            'MONSTER_SODA_CAN': '몬스터/캔.png',
            'MONSTER_PAPER_CUP': '몬스터/종이컵.png',
            'MONSTER_OLD_TIRE': '몬스터/타이어.png',
            'MONSTER_BROKEN_GLASS': '몬스터/깨진병.png',
            'MONSTER_DEAD_BATTERY': '몬스터/건전지.png',
            'MONSTER_REFRIGERATOR': '몬스터/냉장고.png',
            'MONSTER_POLLUTED_WATER': '몬스터/요염된물.png',
            'MONSTER_FLYING_BALLOON': '몬스터/풍선.png',
            'MONSTER_WASTE_OIL_DRUM': '몬스터/드럼통.png',
            
            // 보스 이미지
            'BOSS_TRASH_GOLEM': '보스/1.png',
            'BOSS_SMOG_DRAGON': '보스/2.png',
            'BOSS_PLASTIC_OCEAN_TITAN': '보스/3.png'
        };
        
        // 모든 이미지 로드
        const promises = [];
        for (const [name, path] of Object.entries(imagePaths)) {
            promises.push(this.loadImage(name, path));
        }
        
        await Promise.all(promises);
        this.loaded = true;
        console.log('이미지 로드 완료');
    }
    
    // 이미지 가져오기
    get(name) {
        return this.images[name] || null;
    }
    
    // 이미지가 로드되었는지 확인
    isLoaded(name) {
        return this.images[name] !== undefined && this.images[name] !== null;
    }
}

// 전역 이미지 로더 인스턴스
const imageLoader = new ImageLoader();

