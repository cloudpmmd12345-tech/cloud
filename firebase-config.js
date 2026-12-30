rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/items/{id} {
      // 본인 이메일로 바꾸세요. 목록에 있는 계정만 사용할 수 있습니다.
      allow read, write: if request.auth != null && request.auth.uid == uid
        && request.auth.token.email in ['cloudpmmd12345@gmail.com'];
    }
  }
}
