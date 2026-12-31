// Nội dung của trang. Muốn đổi chữ hoặc ảnh thì sửa ở file này.
const CONFIG = {
  name: 'Ngọc Huyền', // tên hiện trên bìa, phong thư và lời chúc cuối trang
  birthDate: '', // ngày sinh dạng YYYY-MM-DD, để trống cũng được
  age: 17, // số trên nến và thẻ quà

  // Ảnh bên trong hộp quà
  portrait: 'images/chan-dung.jpg',

  // Album: src là ảnh nhỏ tỉ lệ 4:5, full là ảnh khi xem lớn
  photos: [
    { src: 'images/anh-1-t.jpg', full: 'images/anh-1.jpg', caption: 'Áo dài trắng tinh khôi' },
    { src: 'images/anh-2-t.jpg', full: 'images/anh-2.jpg', caption: 'Bảng đen đầy kỷ niệm' },
    { src: 'images/anh-3-t.jpg', full: 'images/anh-3.jpg', caption: 'Ơ kìa, đừng chụp nữa mà!' },
    { src: 'images/anh-4-t.jpg', full: 'images/anh-4.jpg', caption: 'Đóng khung nụ cười' },
    { src: 'images/anh-5-t.jpg', full: 'images/anh-5.jpg', caption: 'Nụ cười tỏa nắng' },
    { src: 'images/anh-6-t.jpg', full: 'images/anh-6.jpg', caption: 'Một trời bong bóng' },
  ],

  // Ảnh ghép nền cuối trang: [đường dẫn, rộng, cao]
  wall: [
    ['images/tuong-01.jpg', 360, 472],
    ['images/tuong-02.jpg', 360, 541],
    ['images/tuong-03.jpg', 360, 240],
    ['images/tuong-04.jpg', 360, 541],
    ['images/tuong-05.jpg', 360, 541],
    ['images/tuong-06.jpg', 360, 541],
    ['images/tuong-07.jpg', 360, 240],
    ['images/tuong-08.jpg', 360, 541],
    ['images/tuong-09.jpg', 360, 240],
    ['images/tuong-10.jpg', 360, 541],
    ['images/tuong-11.jpg', 360, 541],
    ['images/tuong-12.jpg', 360, 541],
    ['images/tuong-13.jpg', 360, 541],
    ['images/tuong-14.jpg', 360, 240],
    ['images/tuong-15.jpg', 360, 541],
    ['images/tuong-16.jpg', 360, 541],
    ['images/tuong-17.jpg', 360, 240],
    ['images/tuong-18.jpg', 360, 541],
    ['images/tuong-19.jpg', 360, 541],
    ['images/tuong-20.jpg', 360, 541],
    ['images/tuong-21.jpg', 360, 240],
    ['images/tuong-22.jpg', 360, 541],
    ['images/tuong-23.jpg', 360, 541],
  ],

  // Lá thư: mỗi dòng là một đoạn. {name} và {age} tự thay bằng tên và tuổi ở trên
  letter: [
    'Gửi {name},',
    'Huyền ơi, vậy là em đã bước sang tuổi 17 rồi.',
    'Có lẽ tuổi 16 là quãng thời gian em đã trải qua rất nhiều chuyện. Có những điều đến tận bây giờ vẫn chưa thể quên, có những chuyện dù buồn đến đâu em cũng chọn giữ lại cho riêng mình. Chắc hẳn đã có những lúc em trách bản thân vì những quyết định chưa tốt, vì những điều không thể làm được như mong muốn, vì cứ mãi nghĩ về những chuyện đã qua. Có thể em đã dành quá nhiều thời gian để buồn vì người khác, để tiếc nuối những điều không còn nữa, mà đôi khi quên mất rằng chính em cũng cần được quan tâm.',
    'Nếu đã có những ngày em chưa biết cách thương lấy chính mình, những lần em tự đặt quá nhiều áp lực lên vai, hay quên mất rằng em cũng được phép vui vẻ, thì từ tuổi 17 này, mong em sẽ dịu dàng với bản thân hơn một chút. Dù tuổi 16 có thế nào, em cũng đã cố gắng rất nhiều rồi. Mong em có thể tha thứ cho những thiếu sót ấy và nhẹ lòng hơn với tất cả những chuyện đã qua.',
    'Giờ thì tuổi 16 đã ở lại phía sau. Mong tuổi mới của em có thật nhiều ngày vui, có những người thật lòng thương em ở bên cạnh, và có cả một Huyền biết thương lấy chính mình. Mỗi khi mệt, em cứ cho phép bản thân dừng lại nghỉ một chút, vì em xứng đáng với những điều dịu dàng nhất.',
    'Chúc mừng sinh nhật em, Ngọc\u00a0Huyền',
  ],

  // Thẻ lời chúc: [hình, tiêu đề, nội dung]
  wishes: [
    ['flower', 'Luôn xinh đẹp', 'Ngày nào soi gương cũng thấy mình thật xinh và yêu đời.'],
    ['heart', 'Thật nhiều yêu thương', 'Luôn được bao bọc bởi những người thương bạn thật lòng.'],
    ['clover', 'May mắn ngập tràn', 'Làm gì cũng suôn sẻ, cầu gì được nấy, thi gì cũng qua.'],
    ['cap', 'Học giỏi, thi tốt', 'Điểm số luôn như ý, kỳ thi nào cũng vượt qua thật nhẹ nhàng.'],
    ['cup', 'Ăn ngon ngủ kỹ', 'Trà sữa luôn đầy trân châu, đêm nào cũng ngủ thật ngon.'],
    ['star', 'Ước gì được nấy', 'Điều bạn thầm ước hôm nay sẽ sớm thành sự thật.'],
  ],
};
