// 장군 무한 반복 방지 단위 검증 스크립트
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

console.log('=== [장군 무한 반복 방지 테스트 시작] ===');

const game = new JanggiGame();
// 빈 보드 생성
game.board = Array(10).fill(null).map(() => Array(9).fill(null));
game.currentTurn = TEAM_CHO;
game.history = [];
game.positionHistory = [];

// 기물 배치
// 초 궁: (4, 1), 초 차: (4, 3), 초 사: (3, 0)
game.board[1][4] = { team: TEAM_CHO, type: TYPE_KING };
game.board[3][4] = { team: TEAM_CHO, type: TYPE_CAR };
game.board[0][3] = { team: TEAM_CHO, type: TYPE_ADVISOR };

// 한 궁: (4, 8), 한 사: (3, 9)
game.board[8][4] = { team: TEAM_HAN, type: TYPE_KING };
game.board[9][3] = { team: TEAM_HAN, type: TYPE_ADVISOR };

game.positionHistory.push(game.getPositionKey());

const ai = new JanggiAI(game);

console.log('초기 상태: 초 차 (4, 3), 한 궁 (4, 8)');

// 1회차 장군 및 복귀
console.log('--- 1회차 왕복 장군 진행 ---');
// 초 차가 (4, 7)로 가서 장군!
game.makeMove(4, 3, 4, 7);
console.log('초 차 장군: (4, 3) -> (4, 7), inCheck =', game.inCheck);
// 한 궁 피신: (4, 8) -> (3, 8)
game.makeMove(4, 8, 3, 8);
// 초 차 복귀: (4, 7) -> (4, 3)
game.makeMove(4, 7, 4, 3);
// 한 궁 복귀: (3, 8) -> (4, 8)
game.makeMove(3, 8, 4, 8);

// 2회차 장군 및 복귀
console.log('--- 2회차 왕복 장군 진행 ---');
// 초 차가 (4, 7)로 가서 장군!
game.makeMove(4, 3, 4, 7);
console.log('초 차 2번째 장군: (4, 3) -> (4, 7), inCheck =', game.inCheck);
// 한 궁 피신: (4, 8) -> (3, 8)
game.makeMove(4, 8, 3, 8);
// 초 차 복귀: (4, 7) -> (4, 3)
game.makeMove(4, 7, 4, 3);
// 한 궁 복귀: (3, 8) -> (4, 8)
game.makeMove(3, 8, 4, 8);

console.log('현재 국면 키 반복 횟수 =', game.getPositionRepetitionCount(game.getPositionKey()));

// 3회차: 이제 초(AI)의 착수 선택!
console.log('--- 3회차 AI 착수 계산 (반복 방지 검증) ---');
const bestMove = ai.getBestMove(TEAM_CHO, 'hard', 1000);
console.log('AI가 선택한 최선수:', bestMove ? `${bestMove.piece.type} (${bestMove.fromX},${bestMove.fromY}) -> (${bestMove.toX},${bestMove.toY})` : '없음');
console.log('무한 반복 회피 플래그(isRepetitionAvoided):', bestMove ? !!bestMove.isRepetitionAvoided : false);

// 검증
if (!bestMove) {
  console.error('FAIL: 착수가 계산되지 않았습니다.');
  process.exit(1);
}

if (bestMove.fromX === 4 && bestMove.fromY === 3 && bestMove.toX === 4 && bestMove.toY === 7) {
  console.error('FAIL: 3회차에도 여전히 동일한 장군 수 (4, 3)->(4, 7)를 두어 무한 반복에 빠졌습니다!');
  process.exit(1);
} else {
  console.log('SUCCESS: 2회 반복 후 3회차에서 동일 장군 (4, 3)->(4, 7)를 두지 않고 성공적으로 다른 수를 선택했습니다!');
  console.log('선택된 대체 착수:', `(${bestMove.fromX},${bestMove.fromY}) -> (${bestMove.toX},${bestMove.toY})`);
}

