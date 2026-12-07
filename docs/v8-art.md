# v8 · 잠옷과 이동 방향 수정

후드티를 벗어 건 뒤에도 같은 옷으로 걷고 자던 연결 오류를 수정했다. 후드티를 거는 동작 뒤 잠깐의 화면 전환으로 하늘색 잠옷을 입으며, 털은 걸어 둔 후드티에 남는다. 프롤로그가 끝나면 잠옷 표시 상태를 해제한다. 본편 취침 장면도 잠옷의 깨어 있는 모습과 잠든 모습을 구분한다.

이미지 두 장은 **내장 ImageGen**으로 기존 원본을 편집해 생성했다. 서 있는 인물은 `assets/v7/r6-people-v2-2px.png`, 침대는 `assets/r6-extras.png`의 두 침대 장면을 실제 참조로 전달했다. 기존 이미지 파일은 덮어쓰지 않았다. 새 파일은 `assets/v8/v8-pajamas-2px.png`(768×512, 96×128칸)와 `assets/v8/v8-bed-pajamas.png`(1636×486, 두 칸)다. 출력 자산 해시는 같은 폴더의 `asset-manifest.json`에 기록했다.

생성 프롬프트의 핵심 지시:

- 인물: “Make the SAME protagonist wearing proper bedtime pajamas instead of hoodie, jeans or business suit in EVERY cell. Lock her existing face, brown ponytail, skin color, short cute proportions, pixel grid and every limb pose, frame spacing, baseline and composition. Clothing: plain muted pale blue button-front long sleeve pajama shirt, small white collar and cuffs, matching loose pale blue pajama pants, white ankle socks without shoes. NO hoodie, NO hood behind the neck, NO tie, NO red drawstrings, NO backpack, NO cat fur.” 8열×4행, 96×128칸, 발바닥 y123, 선명한 픽셀 경계와 투명 배경도 지정했다.
- 침대: “Change ONLY the visible clothing at the protagonist's shoulders and neck from the gray hoodie with red drawstrings into a plain muted pale blue button-front PAJAMA shirt with a small WHITE collar. Remove the hoodie hood and red drawstrings completely. Preserve her exact brown ponytail, face, skin, and eye state: left frame awake, right frame asleep. Preserve both complete beds in their exact locations, original perspective, wood frame, white pillows, blue checkered blanket and phone unchanged.” 두 칸 배치와 투명 배경을 지정했다.
- 추가 배경 제거 요청: “Remove EVERY trace of the semitransparent brown-gray cloud/gradient/haze rectangles behind and around every sprite. All empty space must be genuinely 100% TRANSPARENT with alpha ZERO; no checkerboard drawn, no cast shadow, no glow, no halo, no semitransparent residue.” 인물 자체는 바꾸지 않도록 지정했다.

생성 원본에 남은 아주 낮은 알파와 부드러운 경계는 게임의 픽셀 PNG 내보내기 단계에서 이진 알파로 정리했다. 최근접 크기 정렬과 칸별 발 기준 정렬만 수행했으며, 옷이나 얼굴을 코드로 그리지 않았다.

이동은 별도로 수정했다. 대화 중 할머니는 주인공을 보지만 집으로 돌아갈 때에는 자기 문 쪽으로 몸을 돌린다. 지도 이동·끌기, 프롤로그 우산 이동과 우산 동행 인물도 이동 방향을 따른다. 한 프레임 안에 끝나는 짧은 주인공 걸음에서도 방향을 갱신하며 이전 행동의 시선 고정값을 해제한다.
