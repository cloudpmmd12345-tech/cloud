# 내 드라이브 (Firebase + GitHub Pages)

## 1. Firebase 설정 (console.firebase.google.com)
1. 프로젝트를 만들고 웹 앱(</>)을 추가한 뒤, 설정값을 `firebase-config.js`에 붙여넣기
2. Authentication > 로그인 방법 > Google 사용 설정
3. Firestore Database 만들기 > 규칙 탭에 `firestore.rules` 붙여넣고 게시
4. `firestore.rules`의 `you@gmail.com`은 게시 전에 본인 이메일로 변경

무료(Spark) 요금제 그대로 사용합니다. Storage는 켜지 않습니다.
파일은 Firestore에 나눠 저장합니다(파일당 10MB 이하, 총 저장 1GiB 무료).

## 2. GitHub에 올리기
GitHub에서 빈 저장소를 만든 뒤, 이 폴더에서:

    git init
    git add .
    git commit -m "my drive"
    git branch -M main
    git remote add origin https://github.com/아이디/저장소.git
    git push -u origin main

## 3. 배포
1. 저장소 Settings > Pages > Deploy from a branch > main, /(root) > Save
2. Firebase Authentication > 설정 > 승인된 도메인에 `아이디.github.io` 추가
3. `https://아이디.github.io/저장소/` 접속

## 참고
- `firebase-config.js`의 값은 공개되어도 되는 식별자입니다. 보안은 규칙 파일이 담당합니다.
- 로컬 테스트: `python -m http.server` 실행 후 http://localhost:8000
