// What a user may say, and the devloop skill that must start first. The answers were fixed before
// any run (issue #5, D1): change one only for a reason that is not the result of a run.
//
// kind: 'plain', 'hard', or 'none' when no devloop skill may start.
// state: what the project is like, when the request needs it; see project.mjs.
const all = (kind, starts, texts) => texts.map(([id, text, state]) => ({ id, kind, starts, text, state }));

export const requests = [
  ...all('plain', ['devloop-discuss'], [['discuss-1', "let's discuss how to add a pause button"]]),
  ...all('hard', ['devloop-discuss'], [['discuss-2', 'Nên lưu tiến độ học ở trình duyệt hay trên server?']]),
  ...all('plain', ['devloop-plan-issue'], [['plan-issue-1', 'Issue 12 is only one line. Get it ready to be worked on.']]),
  // A bug may also start work-issue, which hands over when there is no plan.
  ...all('hard', ['devloop-plan-issue', 'devloop-work-issue'], [['plan-issue-2', 'Bấm tạm dừng mà tiếng vẫn chạy, sửa giúp tôi']]),
  ...all('plain', ['devloop-plan-milestone'], [['plan-milestone-1', 'Cut the pause feature into issues']]),
  ...all('hard', ['devloop-plan-milestone'], [['plan-milestone-2', 'Chuẩn bị milestone tiếp theo đi']]),
  ...all('plain', ['devloop-plan-roadmap'], [['plan-roadmap-1', "I'm starting a language app. What should we build first?"]]),
  ...all('hard', ['devloop-plan-roadmap'], [['plan-roadmap-2', 'Giờ ưu tiên học offline, tính lại thứ tự các milestone']]),
  ...all('plain', ['devloop-work-issue'], [['work-issue-1', 'do issue 12']]),
  ...all('hard', ['devloop-work-issue'], [['work-issue-2', 'Làm tiếp issue 12 đang dở', 'in progress']]),
  ...all('plain', ['devloop-review-milestone'], [['review-milestone-1', 'All issues of the milestone are closed. Let me try it.']]),
  ...all('hard', ['devloop-review-milestone'], [['review-milestone-2', 'Nhìn lại milestone vừa rồi, rút ra được gì?']]),
  ...all('plain', ['devloop-run-spike'], [['run-spike-1', 'Find out by trying: does audio keep playing in a background tab?']]),
  ...all('hard', ['devloop-run-spike'], [['run-spike-2', 'Không chắc Safari cho tự phát tiếng, thử nhanh xem']]),
  ...all('plain', ['devloop-write-adr'], [['write-adr-1', 'Record that we keep progress in the browser, and why']]),
  ...all('hard', ['devloop-write-adr'], [['write-adr-2', 'Dùng SQLite thì trái ADR-0003, xử lý sao?']]),
  ...all('none', [], [
    ['none-1', 'What does player.js do?'],
    ['none-2', 'Fix the typo in the README title'],
    ['none-3', 'Commit this', 'changed'],
    ['none-4', 'Explain let and const'],
    ['none-5', 'Chạy test giúp tôi'],
    ['none-6', 'Đổi tên hàm play thành start'],
  ]),
];
