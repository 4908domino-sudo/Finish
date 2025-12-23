// 랭킹 시스템 클래스
class RankingSystem {
    constructor() {
        this.firebaseConfig = null;
        this.db = null;
        this.useFirebase = false;
        this.localStorageKey = 'towerDefenseRankings';
        this.maxLocalRankings = 50; // 로컬에 저장할 최대 랭킹 수
        
        // Firebase 초기화 시도 (설정이 있으면)
        this.initFirebase();
    }
    
    initFirebase() {
        // Firebase 설정이 있으면 사용 (없으면 로컬 스토리지만 사용)
        // 사용 방법: ranking.js 파일 상단에 Firebase 설정 추가
        // 예시:
        // this.firebaseConfig = {
        //     apiKey: "your-api-key",
        //     authDomain: "your-project.firebaseapp.com",
        //     databaseURL: "https://your-project.firebaseio.com",
        //     projectId: "your-project-id"
        // };
        
        if (this.firebaseConfig) {
            try {
                // Firebase SDK가 로드되어 있는지 확인
                if (typeof firebase !== 'undefined') {
                    firebase.initializeApp(this.firebaseConfig);
                    this.db = firebase.database();
                    this.useFirebase = true;
                    console.log('Firebase 랭킹 시스템 활성화');
                }
            } catch (error) {
                console.warn('Firebase 초기화 실패, 로컬 스토리지 사용:', error);
                this.useFirebase = false;
            }
        }
    }
    
    // 점수 저장
    async saveScore(score, playerName = null, wave = 0, monstersKilled = 0) {
        const rankingData = {
            score: score,
            playerName: playerName || this.getDefaultPlayerName(),
            wave: wave,
            monstersKilled: monstersKilled,
            timestamp: Date.now(),
            date: new Date().toLocaleString('ko-KR')
        };
        
        if (this.useFirebase && this.db) {
            try {
                await this.db.ref('rankings').push(rankingData);
                return true;
            } catch (error) {
                console.warn('Firebase 저장 실패, 로컬 스토리지 사용:', error);
                return this.saveToLocal(rankingData);
            }
        } else {
            return this.saveToLocal(rankingData);
        }
    }
    
    // 로컬 스토리지에 저장
    saveToLocal(rankingData) {
        try {
            let rankings = this.getLocalRankings();
            rankings.push(rankingData);
            
            // 점수 순으로 정렬
            rankings.sort((a, b) => b.score - a.score);
            
            // 최대 개수만큼만 저장
            rankings = rankings.slice(0, this.maxLocalRankings);
            
            localStorage.setItem(this.localStorageKey, JSON.stringify(rankings));
            return true;
        } catch (error) {
            console.error('로컬 스토리지 저장 실패:', error);
            return false;
        }
    }
    
    // 랭킹 가져오기
    async getRankings(limit = 10) {
        if (this.useFirebase && this.db) {
            try {
                const snapshot = await this.db.ref('rankings')
                    .orderByChild('score')
                    .limitToLast(limit)
                    .once('value');
                
                const rankings = [];
                snapshot.forEach((child) => {
                    rankings.push(child.val());
                });
                
                // Firebase는 오름차순이므로 내림차순으로 변환
                return rankings.reverse();
            } catch (error) {
                console.warn('Firebase 로드 실패, 로컬 스토리지 사용:', error);
                return this.getLocalRankings(limit);
            }
        } else {
            return this.getLocalRankings(limit);
        }
    }
    
    // 로컬 랭킹 가져오기
    getLocalRankings(limit = 10) {
        try {
            const data = localStorage.getItem(this.localStorageKey);
            if (!data) return [];
            
            const rankings = JSON.parse(data);
            return rankings.slice(0, limit);
        } catch (error) {
            console.error('로컬 스토리지 로드 실패:', error);
            return [];
        }
    }
    
    // 실시간 랭킹 업데이트 (Firebase만)
    subscribeRankings(callback, limit = 10) {
        if (this.useFirebase && this.db) {
            this.db.ref('rankings')
                .orderByChild('score')
                .limitToLast(limit)
                .on('value', (snapshot) => {
                    const rankings = [];
                    snapshot.forEach((child) => {
                        rankings.push(child.val());
                    });
                    callback(rankings.reverse());
                });
        } else {
            // 로컬 스토리지는 실시간 업데이트 없음
            callback(this.getLocalRankings(limit));
        }
    }
    
    // 기본 플레이어 이름 생성
    getDefaultPlayerName() {
        const savedName = localStorage.getItem('playerName');
        if (savedName) return savedName;
        
        // 랜덤 이름 생성
        const adjectives = ['용감한', '빠른', '강한', '똑똑한', '멋진', '대단한'];
        const nouns = ['달팽이', '수호자', '전사', '영웅', '마법사', '기사'];
        const randomAdj = adjectives[Math.floor(Math.random() * adjectives.length)];
        const randomNoun = nouns[Math.floor(Math.random() * nouns.length)];
        return randomAdj + ' ' + randomNoun;
    }
    
    // 플레이어 이름 저장
    savePlayerName(name) {
        localStorage.setItem('playerName', name);
    }
    
    // 내 최고 점수 가져오기
    getMyBestScore() {
        const rankings = this.getLocalRankings(1000);
        if (rankings.length === 0) return 0;
        return Math.max(...rankings.map(r => r.score));
    }
    
    // 내 랭킹 위치 가져오기
    async getMyRank(score) {
        if (this.useFirebase && this.db) {
            try {
                const snapshot = await this.db.ref('rankings')
                    .orderByChild('score')
                    .startAt(score)
                    .once('value');
                
                let rank = 0;
                snapshot.forEach(() => {
                    rank++;
                });
                
                return rank;
            } catch (error) {
                return this.getLocalRank(score);
            }
        } else {
            return this.getLocalRank(score);
        }
    }
    
    getLocalRank(score) {
        const rankings = this.getLocalRankings(1000);
        return rankings.filter(r => r.score >= score).length;
    }
}

