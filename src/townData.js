// Villager pieces (cylinder "professor" = A, cone "postie" = B) and the seven Diwa buildings.
const A = { cone: false, coat: '#6b5b52', panel: true, accent: '#f0a44a', tri: '#4a7fd4', skin: '#f0c2ac', cap: '#26262d', hat2: true, specs: true, base: '#26262d', held: 'clip' }
const B = { cone: true, stripes: ['#d62839', '#f5f5f5', '#2f4ba0'], skin: '#efb59c', cap: '#6b7a8f', badge: true, specs: false, base: '#dcdcdc', held: 'book' }
export const STYLES = { A, B, P: { ...B, stripes: ['#ffd23f', '#fff', '#d62839'], cap: '#d62839', base: '#ffd23f' } }

// x,y = top tile of the 3x3 footprint. The door faces +x, the visitor stands on the tile in front of it.
export const BUILDINGS = [
  { id: 'textbook', name: 'Textbook', icon: '📘', x: 7, y: 7, h: 70, rh: 34, wall: '#f4b860', roof: '#d1495b', tag: 'Additional print materials',
    does: 'Browse the print materials that go with the textbooks: worksheets, handouts and teacher aids. The textbooks themselves are not included.', crumbs: ['School year', 'Grade level', 'Subject'] },
  { id: 'sem', name: 'SEM', icon: '📰', x: 14, y: 7, h: 62, rh: 30, wall: '#8ecae6', roof: '#2a6f97', tag: 'Magazine archive',
    does: 'Read back issues of the SEM magazine, organized by school year, grade level and subject.', crumbs: ['School year', 'Grade level', 'Subject'] },
  { id: 'genyo', name: 'Genyo', icon: '💡', x: 7, y: 14, h: 76, rh: 36, wall: '#b8a1f0', roof: '#6a4c93', tag: 'Tutorials and games',
    does: 'Watch sample tutorials by grade level and subject, and play the featured game made with Diwa Game Builder.', crumbs: ['Grade level', 'Subject'] },
  { id: 'checkbox', name: 'Checkbox', icon: '✅', x: 14, y: 14, h: 66, rh: 32, wall: '#95d5b2', roof: '#2d6a4f', tag: 'Sample activities',
    does: 'Try sample activities that the system assigns automatically, organized by grade level and subject.', crumbs: ['Grade level', 'Subject'] },
  { id: 'training', name: 'Training Arena', icon: '🎓', x: 21, y: 7, h: 84, rh: 28, wall: '#ffa66b', roof: '#b5441b', tag: 'Past webinars',
    does: 'Watch recordings of past Diwa webinars whenever you like.', crumbs: ['Webinar'] },
  { id: 'mind', name: 'Diwa Mind Games', icon: '🧩', x: 21, y: 14, h: 64, rh: 34, wall: '#ffadc6', roof: '#c9184a', tag: 'Brain games',
    does: 'Play brain teasers and logic games made for learners across grade levels.', crumbs: ['Game'] },
  { id: 'sales', name: 'Sales Space', icon: '💼', x: 7, y: 21, h: 72, rh: 30, wall: '#ffd166', roof: '#7f5539', tag: 'Sales team only', salesOnly: true,
    does: 'Presentations of the different Diwa products, for use by the sales team.', crumbs: ['Product'] },
]

export const NPCS = [
  { id: 'mica', name: 'Mica Reyes', role: 'Librarian', s: 'A', over: {}, friends: ['tala', 'dante'] },
  { id: 'santos', name: 'Prof. Santos', role: 'Math teacher', s: 'A', over: { coat: '#3c4a6b', accent: '#e5e5e5' }, friends: ['mica', 'joy'] },
  { id: 'tala', name: 'Tala Cruz', role: 'Lab assistant', s: 'B', over: { stripes: ['#2ec4b6', '#fff', '#1d6f8a'], cap: '#2ec4b6' }, friends: ['migs', 'mica'] },
  { id: 'migs', name: 'Migs Lim', role: 'Art student', s: 'B', over: { stripes: ['#9b5de5', '#fff', '#f15bb5'], cap: '#f15bb5' }, friends: ['tala', 'bea'] },
  { id: 'bea', name: 'Bea Tan', role: 'Barista', s: 'A', over: { coat: '#a05a2c', accent: '#fff3c4', tri: '#f9a03f' }, friends: ['migs', 'joy'] },
  { id: 'dante', name: 'Dante Ong', role: 'Hall monitor', s: 'A', over: { coat: '#2d3a8c', accent: '#ffd23f' }, friends: ['santos', 'mica'] },
  { id: 'joy', name: 'Joy Villar', role: 'Exchange student', s: 'B', over: {}, friends: ['bea', 'santos'] },
  { id: 'rey', name: 'Rey Cabral', role: 'Teacher', s: 'A', over: { coat: '#4f6b52', accent: '#fff' }, friends: ['joy', 'dante'] },
]
