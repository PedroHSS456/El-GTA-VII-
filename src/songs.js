// Composições fixas. Acordes: "baixo:acorde" por compasso. Melodia: "passo:nota:duração" (16 passos, '|' separa compassos).
const prog = (s) => s.split(',').map((bar) => bar.split(':'));
const song = (name, jp, bpm, swing, lead, drums, A, B, melA, melB) => ({ name, jp, bpm, swing, lead, drums, A: prog(A), B: prog(B), melA, melB });

export const MORE_SONGS = [
  song('Máquina de bebidas', '自販機の光', 76, 0.15, 'bell', 'boombap', 'F2:A3 C4 E4 G4,D2:F3 A3 C4 E4,Bb1:D3 F3 A3 C4,C2:E3 Bb3 D4 A4', 'G1:Bb3 D4 F4 A4,C2:E3 Bb3 D4 G4,A1:G3 C4 E4 B3,D2:F#3 C4 Eb4 A4',
    '0:C5:3 4:A4:3 8:G5:6|2:F5:2 4:E5:4 10:C5:5|0:D5:3 4:F5:3 8:A5:6|0:G5:4 6:E5:2 8:C5:7', '0:Bb4:2 2:D5:2 4:A5:8|0:G5:4 6:E5:2 8:D5:6|0:E5:3 4:C5:3 8:B4:6|0:Eb5:4 4:D5:4 8:F#5:7'),
  song('Varanda de verão', '夏の縁側', 70, 0.14, 'koto', 'brush', 'G1:B3 D4 F#4,E2:G3 B3 D4,C2:E3 G3 B3,D2:G3 C4 E4 A4', 'A1:C4 E4 G4,B1:A3 D4 F#4,C2:E3 G3 B3,D2:F#3 A3 E4',
    '0:D5:2 2:E5:2 4:G5:6 12:B5:3|0:A5:2 2:G5:2 4:E5:8|0:G5:3 4:E5:3 8:D5:3 12:B4:3|0:D5:6 8:E5:2 10:A4:6', '0:E5:4 4:G5:4 8:A5:6|0:F#5:3 4:D5:3 8:B4:8|0:C5:2 4:E5:2 8:G5:2 10:B5:6|0:A5:8 10:F#5:5'),
  song('Rua das lanternas', '提灯の通り', 84, 0.18, 'keys', 'boombap', 'C2:Eb3 G3 Bb3 D4,F2:Ab3 C4 Eb4 G4,Ab1:C4 Eb4 G4,G1:B3 F4 Eb4', 'Eb2:G3 Bb3 D4,D2:F3 Ab3 C4,G1:B3 D4 F4,C2:G3 Bb3 Eb4',
    '0:G5:2 3:Eb5:2 6:D5:4 12:C5:3|0:Ab5:3 4:G5:3 8:Eb5:7|0:C5:2 2:Eb5:2 4:G5:6 12:Bb5:3|0:B4:4 6:D5:2 8:F5:4 12:Eb5:4', '0:Bb5:4 6:G5:2 8:D5:6|0:F5:3 4:Ab5:3 8:C5:8|2:B4:2 4:D5:2 6:F5:2 8:G5:7|0:Eb5:6 8:D5:2 10:C5:6'),
  song('Névoa no arrozal', '田んぼの霧', 60, 0.08, 'flute', 'none', 'D2:E3 A3 D4,G1:D3 B3 F#4,B1:F#3 A3 D4,A1:E3 B3 D4', 'E2:G3 D4 F#4,F#2:A3 D4 E4,G1:B3 D4 F#4,A1:E3 B3 D4',
    '0:A4:6 8:B4:2 10:D5:6|0:E5:8 8:D5:8|0:F#5:4 4:E5:4 8:D5:4 12:B4:4|0:A4:14', '0:B4:4 4:D5:4 8:E5:7|0:F#5:6 8:A5:8|0:B5:4 4:A5:4 8:F#5:6|0:E5:12'),
  song('Janela acesa', '窓の灯り', 74, 0.17, 'keys', 'half', 'Eb2:G3 Bb3 D4 F4,C2:Eb3 G3 Bb3,F2:Ab3 C4 Eb4,Bb1:D4 Ab3 G4', 'Ab1:C4 Eb4 G4,G1:Bb3 D4 F4,F2:Ab3 C4 Eb4,Bb1:Eb4 F4 Ab3',
    '0:G4:2 2:Bb4:2 4:D5:6 12:F5:4|0:Eb5:4 6:C5:2 8:G4:8|0:Ab4:2 2:C5:2 4:Eb5:4 10:G5:5|0:F5:6 8:D5:8', '0:C5:4 4:Eb5:4 8:G5:7|0:F5:3 4:D5:3 8:Bb4:8|0:Ab5:3 4:G5:3 8:Eb5:6|0:F5:8 10:D5:5'),
  song('Ponte vermelha', '赤い橋', 68, 0.1, 'koto', 'half', 'A1:E3 A3 C4,F2:A3 C4 E4,D2:F3 A3 E4,E2:A3 B3 D4', 'F2:A3 C4 E4,G1:B3 D4 E4,A1:C4 E4 B4,E2:G#3 B3 E4',
    '0:E5:3 3:F5:1 4:E5:4 10:C5:2 12:B4:4|0:A4:6 8:C5:2 10:E5:6|0:F5:3 4:E5:3 8:A4:8|0:B4:12', '0:A5:4 4:F5:2 6:E5:8|0:D5:3 4:E5:3 8:B5:8|0:A5:6 8:E5:2 10:C5:6|0:B4:4 4:C5:2 6:B4:10'),
  song('Dia de bicicleta', '自転車日和', 88, 0.13, 'bell', 'boombap', 'D2:F#3 A3 C#4,B1:A3 D4 F#4,G1:B3 D4 F#4,A1:C#4 G3 B3', 'E2:G3 B3 D4,F#2:A3 C#4 E4,G1:B3 D4 F#4,A1:C#4 E4 B3',
    '0:F#5:2 2:A5:2 6:F#5:2 8:E5:3 12:D5:3|0:F#5:4 6:D5:2 8:B4:6|0:D5:2 2:E5:2 4:F#5:2 6:A5:6|0:E5:6 8:C#5:2 10:A4:5', '0:G5:3 4:E5:3 8:B4:6|0:A5:3 4:E5:3 8:C#5:6|0:B5:4 4:A5:2 6:F#5:6|0:E5:8 12:A5:4'),
  song('Três da manhã', '午前三時', 62, 0.2, 'keys', 'brush', 'Bb1:Db3 F3 Ab3 C4,Gb1:Bb3 Db4 F4,Eb2:Gb3 Bb3 Db4 F4,F2:A3 Eb4 Ab4', 'Db2:F3 Ab3 C4,Ab1:C4 Eb4 F4,Gb1:Bb3 Db4 F4,F2:A3 Eb4 Ab4',
    '0:F5:8 10:Db5:5|0:Bb4:4 4:Db5:4 8:F5:8|2:Gb5:2 4:F5:4 8:Db5:7|0:C5:6 8:A4:8', '0:Ab5:6 8:F5:4 12:C5:4|0:Eb5:12|0:Db5:4 4:F5:4 8:Bb5:7|0:A5:6 8:Eb5:8'),
  song('Caminho das cerejeiras', '桜道', 78, 0.12, 'koto', 'boombap', 'A1:C#4 E4 G#4,F#2:A3 C#4 E4,D2:F#3 A3 C#4,E2:A3 D4 F#4', 'B1:A3 D4 F#4,C#2:G#3 B3 E4,D2:F#3 A3 C#4,E2:G#3 B3 F#4',
    '0:E5:3 4:F#5:2 6:A5:6 12:B5:3|0:A5:4 4:E5:4 8:C#5:8|0:F#5:3 4:A5:3 8:E5:6|0:F#5:4 6:E5:2 8:B4:7', '0:D5:2 2:F#5:2 4:B5:8|0:G#5:4 4:E5:4 8:B4:8|0:C#5:2 4:F#5:2 8:A5:7|0:B5:6 8:G#5:6'),
  song('Maré baixa', '引き潮', 64, 0.09, 'flute', 'brush', 'C2:E3 G3 B3 D4,A1:C4 E4 G4 B4,F1:A3 B3 E4,G1:F3 B3 E4', 'F1:A3 C4 E4,E2:G3 B3 D4,D2:F3 C4 E4,C2:E3 G3 B3',
    '0:G5:8 10:E5:6|0:C5:6 8:B4:8|0:A4:4 4:B4:4 8:E5:8|0:D5:12', '0:A5:6 8:G5:8|0:B4:4 4:D5:4 8:G5:8|0:F5:4 4:E5:4 8:C5:8|0:E5:14'),
  song('Telefone público', '公衆電話', 70, 0.16, 'bell', 'half', 'G1:Bb3 D4 F4 A4,Eb2:G3 Bb3 D4,C2:Eb3 Bb3 D4,D2:F#3 C4 Eb4', 'Bb1:D4 F4 A4,F2:A3 C4 D4,Eb2:G3 Bb3 D4,D2:F#3 C4 Eb4',
    '0:D5:4 6:Bb4:2 8:A4:6|0:G4:3 4:Bb4:3 8:D5:8|0:Eb5:4 4:D5:4 8:G5:6|0:F#5:6 8:A5:6', '0:F5:3 4:A5:3 8:D5:8|0:C5:4 4:D5:4 8:F5:8|0:G5:3 4:D5:3 8:Bb4:8|0:A4:8 8:F#4:8'),
  song('Volta pra casa', '帰り道', 82, 0.18, 'keys', 'boombap', 'C2:E3 G3 B3 D4,B1:D#3 A3 C4 F#4,E2:G3 B3 D4 F#4,G1:F3 B3 D4 E4', 'A1:C4 E4 G4 B4,D2:F#3 C4 E4,G1:B3 D4 F#4,C2:E3 B3 F#4',
    '0:E5:2 3:G5:2 6:B5:4 12:A5:3|0:F#5:4 4:D#5:4 8:C5:6|0:B4:2 2:D5:2 4:E5:2 6:F#5:8|0:D5:4 6:B4:2 8:G4:7', '0:C5:2 4:E5:2 8:G5:7|0:F#5:6 8:E5:8|0:D5:3 4:F#5:3 8:B5:6|0:F#5:10 12:E5:4'),
];
