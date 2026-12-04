// 장군 무한 반복 방지 정밀 검증 스크립트 2
const fs = require('fs');
const path = require('path');

function loadEngine(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8').split(/\r?\n/);
  const start = html.findIndex(l => l.startsWith('const TEAM_CHO'));
  const end = html.findIndex(l => l.startsWith('// [크로스플랫폼 통합 네이티브 브릿지'));
  const code = html.slice(start, end - 1).join('\n');
  return new Function(code + '\nreturn { JanggiGame, JanggiAI, TEAM_CHO, TEAM_HAN, TYPE_KING, TYPE_CAR, TYPE_ADVISOR, TYPE_PAWN };')();
}

const engine = loadEngine(path.join(__dirname, '..', 'index.html'));
const { JanggiGame, JanggiAI, TEAM_CHO, TEAM_HAN, TYPE_KING, TYPE_CAR, TYPE_ADVISOR } = engine;

console.log('=== [정밀 장군 무한 반복 방지 테스트 2] ===');

const game = new JanggiGame();
game.board = Array(10).fill(null).map(() => Array(9).fill(null));
game.currentTurn = TEAM_CHO;
game.history = [];
game.positionHistory = [];

// 기물 배치:
// 초 궁: (4, 1), 초 차: (3, 5), 초 졸: (0, 3)
// 한 궁: (4, 9), 한 사: (3, 9), (5, 9)
// 초 차가 (4, 5)로 오면 (4, 9)의 한 궁에게 원거리 차 장군이 됨 (4열 개방)
// 한 궁은 장군을 피하기 위해 (4, 9)에서 (4, 8) 또는 (5, 8) 등으로 이동
game.board[1][4] = { team: TEAM_CHO, type: TYPE_KING };
game.board[5][3] = { team: TEAM_CHO, type: TYPE_CAR }; // 초 차 (3, 5)
game.board[3][0] = { team: TEAM_CHO, type: TYPE_ADVISOR }; // 다른 합법 수용 기물

game.board[9][4] = { team: TEAM_HAN, type: TYPE_KING }; // 한 궁 (4, 9)
game.board[9][3] = { team: TEAM_HAN, type: TYPE_ADVISOR }; // 한 사 (3, 9)
game.board[9][5] = { team: TEAM_HAN, type: TYPE_ADVISOR }; // 한 사 (5, 9)

game.positionHistory.push(game.getPositionKey());

const ai = new JanggiAI(game);

console.log('--- 1회차 왕복 장군 ---');
// 1) 초 차 (3, 5) -> (4, 5) 장군!
game.makeMove(3, 5, 4, 5);
console.log('초 차 장군: (3, 5) -> (4, 5), inCheck =', game.inCheck);
// 2) 한 궁 피신: (4, 9) -> (4, 8)
game.makeMove(4, 9, 4, 8);
// 3) 초 차 복귀: (4, 5) -> (3, 5)
game.makeMove(4, 5, 3, 5);
// 4) 한 궁 복귀: (4, 8) -> (4, 9)
game.makeMove(4, 8, 4, 9);

console.log('--- 2회차 왕복 장군 ---');
// 1) 초 차 (3, 5) -> (4, 5) 장군!
game.makeMove(3, 5, 4, 5);
console.log('초 차 2번째 장군: (3, 5) -> (4, 5), inCheck =', game.inCheck);
// 2) 한 궁 피신: (4, 9) -> (4, 8)
game.makeMove(4, 9, 4, 8);
// 3) 초 차 복귀: (4, 5) -> (3, 5)
game.makeMove(4, 5, 3, 5);
// 4) 한 궁 복귀: (4, 8) -> (4, 9)
game.makeMove(4, 8, 4, 9);

console.log('2회 왕복 후 현재 국면 발생 횟수 =', game.getPositionRepetitionCount(game.getPositionKey()));

console.log('--- 3회차: AI 착수 계산 ---');
const bestMove = ai.getBestMove(TEAM_CHO, 'hard', 1000);
console.log('AI 최선수:', bestMove ? `(${bestMove.fromX},${bestMove.fromY}) -> (${bestMove.toX},${bestMove.toY})` : '없음');
console.log('isRepetitionAvoided:', bestMove ? !!bestMove.isRepetitionAvoided : false);

if (bestMove.fromX === 3 && bestMove.fromY === 5 && bestMove.toX === 4 && bestMove.toY === 5) {
  console.error('FAIL: 3회차에도 또다시 (3, 5) -> (4, 5) 반복 장군을 시도했습니다!');
  process.exit(1);
} else {
  console.log('SUCCESS: 동일 장군 착수 (3, 5)->(4, 5)를 회피하고 다른 안전한 수를 선택했습니다!');
  console.log('선택된 착수:', `(${bestMove.fromX},${bestMove.fromY}) -> (${bestMove.toX},${bestMove.toY})`);
}

