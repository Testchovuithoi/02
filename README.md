# Tool xác nhận chuyển khoản SoDiTEC 2026.1

Tài liệu này dành cho người chưa từng dùng Apps Script. Tool nhận phản hồi từ hai Google Form, gửi email xác nhận đăng ký và hướng dẫn thanh toán, tạo mã chuyển khoản, rồi đối chiếu mã và khóa học khi học viên nộp ảnh biên lai.

> **Chỉ demo bằng dữ liệu giả.** Sheet hiện cho phép bất kỳ ai có đường liên kết chỉnh sửa. Người có link có thể xem, sửa hoặc xóa thông tin trong Sheet và chỉnh mã Apps Script gắn với Sheet. Không nhập thông tin cá nhân hay biên lai thật vào bản đang mở quyền này.

## 1. Các link của bộ demo hiện tại

### Link dành cho học viên điền

- [Điền Form đăng ký khóa học](https://docs.google.com/forms/d/e/1FAIpQLSfc0c0GpOmwzGsFDT-Z9WywOL0REHr6SS4HnnUq_j--VFAVqQ/viewform)
- [Nộp Form minh chứng chuyển khoản](https://docs.google.com/forms/d/e/1FAIpQLScV0ytYY6f-MFwn1hIcpJRk7m9AmFMvuSbv7H_yc9jBq7nHVg/viewform)

Học viên chỉ cần hai link Form ở trên. Đây là link mở biểu mẫu để trả lời, không phải link chỉnh sửa Form.

### Link dành cho người quản lý dự án

- [Google Sheet lưu phản hồi và kết quả xử lý](https://docs.google.com/spreadsheets/d/1d4dXu0CNbehSmOOmKQgqxczkbPKu_PehQFqJU4OU-AM/edit)
- [Dự án Apps Script gắn với Sheet](https://script.google.com/home/projects/1G_0e_dy52y67_gmJjPFnc0B8JcsBFkzjeTlNag8dD7LyeVGWWkfeTJGa/edit)
- [Trang Trình kích hoạt Apps Script](https://script.google.com/home/projects/1G_0e_dy52y67_gmJjPFnc0B8JcsBFkzjeTlNag8dD7LyeVGWWkfeTJGa/triggers)

Hai Form đang bật nhận phản hồi từ **bất kỳ ai có đường liên kết**. Quyền chỉnh sửa nội dung Form vẫn thuộc người quản lý. Sheet đang cho **bất kỳ ai có link quyền Người chỉnh sửa** theo lựa chọn demo hiện tại.

Form minh chứng có câu hỏi tải ảnh. Google yêu cầu người nộp đăng nhập để tải tệp; ảnh được lưu trong Drive của chủ Form.

**Trạng thái cài đặt hiện tại:** mã đã được lưu vào dự án Apps Script gắn với Sheet; hàm `setupProject` đã chạy thành công, tạo hai tab quản lý và cài hai trigger `xuLyDangKy` / `xuLyMinhChung`. Ba thuộc tính ngân hàng hiện dùng giá trị giả để thử luồng; điều này bỏ lỗi “Thiếu Thuộc tính tập lệnh” nhưng QR tạo ra không hợp lệ và không nhận được tiền. Phản hồi đã lỗi trước đó sẽ không tự chạy lại; trigger chỉ chạy khi có phản hồi Form mới.

## 2. Tool làm gì?

1. Người học gửi Form đăng ký.
2. Apps Script đọc hàng phản hồi mới từ tab **Form responses 2**.
3. Với khóa **Bản mềm**, Script tạo mã duy nhất dạng `SDT26-XXXXXXXX`, tính **69.000đ mỗi khóa** và gửi email có QR thanh toán cùng liên kết Form minh chứng.
4. Với khóa miễn phí, Script gửi email xác nhận miễn phí.
5. Người học gửi mã chuyển khoản, khóa đã thanh toán và ảnh biên lai ở Form minh chứng.
6. Script đọc tab **Form responses 3**, tìm mã, so sánh các khóa, lưu kết quả chờ thủ quỹ kiểm tra.

Script **không kết nối ngân hàng**. Trạng thái khớp chỉ có nghĩa là mã và danh sách khóa phù hợp; thủ quỹ vẫn phải kiểm tra giao dịch trong tài khoản ngân hàng.

## 3. Các tệp mã nguồn

- **Code.gs**: toàn bộ xử lý đăng ký, email/QR, tạo mã và đối chiếu biên lai.
- **appsscript.json**: runtime V8 và múi giờ dự án.
- **README.md**: tài liệu này.

Trong giao diện Apps Script tiếng Việt, tệp mã có thể hiển thị tên **Mã.gs**. Đó vẫn là tệp mã nguồn có thể dán nội dung từ **Code.gs** vào.

## 4. Các tab trong Sheet

Hai tab phản hồi thô do Google Forms tạo:

- **Form responses 2**: phản hồi Form đăng ký.
- **Form responses 3**: phản hồi Form minh chứng.

Không đổi tên hai tab này khi chưa sửa phần CONFIG trong mã.

Sau khi chạy hàm `setupProject`, Script tạo thêm:

- **Sheet_DangKy**: thông tin đăng ký đã chuẩn hóa, loại khóa, số tiền, mã chuyển khoản và trạng thái.
- **Sheet_MinhChung**: mã và khóa nộp lên, link ảnh, kết quả đối soát.

Không nhập thêm cột vào hai tab phản hồi thô. Script đọc theo tiêu đề câu hỏi nên thứ tự cột có thể thay đổi, nhưng tên/ý nghĩa câu hỏi phải còn nhận diện được.

## 5. Cài mã vào Apps Script

1. Mở [Google Sheet quản lý](https://docs.google.com/spreadsheets/d/1d4dXu0CNbehSmOOmKQgqxczkbPKu_PehQFqJU4OU-AM/edit).
2. Chọn **Tiện ích mở rộng → Apps Script**.
3. Mở tệp **Mã.gs**.
4. Chọn toàn bộ nội dung cũ, xóa, rồi dán toàn bộ nội dung của tệp **Code.gs**.
5. Bấm biểu tượng **Lưu dự án**.
6. Đặt tên dự án, ví dụ **SoDiTEC - Xác nhận chuyển khoản 2026.1**.

Không bấm **Chạy** trực tiếp vào `xuLyDangKy` hoặc `xuLyMinhChung`: hai hàm này cần sự kiện gửi Form.

## 6. Cấu hình QR và email

Ba thuộc tính của dự án hiện đang có giá trị giả. Nếu bạn cần thử gửi email, dùng email thử do bạn kiểm soát và không quét/chuyển tiền từ QR đó. Để kiểm tra QR thật, thay chúng bằng thông tin của tài khoản thử nghiệm được phép dùng.

Để thêm hoặc thay các thuộc tính trong Apps Script:

1. Mở **Cài đặt dự án** (bánh răng).
2. Tìm **Thuộc tính tập lệnh** → **Thêm thuộc tính tập lệnh**.
3. Thêm:

| Tên thuộc tính | Giá trị |
|---|---|
| `BANK_ID` | Mã ngân hàng được VietQR hỗ trợ |
| `ACCOUNT_NO` | Số tài khoản nhận tiền |
| `ACCOUNT_NAME` | Tên chủ tài khoản |

Không đăng các giá trị tài khoản ngân hàng lên README/GitHub. `LINK_FORM_MINH_CHUNG` được hàm `setupProject` tự đặt thành link Form minh chứng hiện tại.

Nếu chưa cấu hình đủ ba giá trị ngân hàng, đăng ký có khóa Bản mềm sẽ ghi lỗi cấu hình và không gửi email thanh toán. Đăng ký khóa miễn phí không cần cấu hình ngân hàng.

## 7. Cài hai trình kích hoạt

Hàm `setupProject` tự tạo hai trình kích hoạt cho bảng tính. Khi được chạy, nó:

- tạo các tab quản lý nếu chưa có;
- đặt link Form minh chứng vào thuộc tính tập lệnh;
- xóa trigger cũ trùng với hai hàm này rồi cài lại.

Hai hàm xử lý:

| Hàm | Nguồn sự kiện | Loại sự kiện |
|---|---|---|
| `xuLyDangKy` | Từ bảng tính | Khi gửi biểu mẫu |
| `xuLyMinhChung` | Từ bảng tính | Khi gửi biểu mẫu |

Để cài thủ công trong giao diện tiếng Việt: Apps Script → biểu tượng đồng hồ **Trình kích hoạt** → **Thêm trình kích hoạt**. Chọn hàm cần cài, nguồn sự kiện **Từ bảng tính**, loại sự kiện **Khi gửi biểu mẫu**, rồi **Lưu**. Lặp lại cho hàm còn lại.

Trigger chạy bằng tài khoản của người cài đặt và dùng quyền của tài khoản đó để đọc Sheet hoặc gửi email. Cấu hình Sheet đang mở cho mọi người sửa, vì vậy chỉ cài trigger sau khi hiểu rằng người có link có thể sửa mã Script. Nếu dùng thật, hãy chuyển Sheet sang quyền hạn chế trước khi cài trigger.

## 8. Chạy demo bằng dữ liệu giả

Chỉ gửi dữ liệu thử do bạn tự tạo. Không dùng email, MSSV, số điện thoại, mã giao dịch hay ảnh biên lai thật vì Sheet đang mở quyền chỉnh sửa cho người có link.

1. Cấu hình `BANK_ID`, `ACCOUNT_NO`, `ACCOUNT_NAME` bằng giá trị thử dành riêng cho demo; không dùng tài khoản thật.
2. Cài hai trigger như mục 7.
3. Mở [Form đăng ký để học viên điền](https://docs.google.com/forms/d/e/1FAIpQLSfc0c0GpOmwzGsFDT-Z9WywOL0REHr6SS4HnnUq_j--VFAVqQ/viewform).
4. Nhập tên/email thử và chọn một khóa **Bản mềm**.
5. Kiểm tra tab **Sheet_DangKy** có mã dạng `SDT26-XXXXXXXX`, tiền **69.000đ**, trạng thái chờ thanh toán; hộp thư thử nhận email có QR.
6. Sao chép mã đó. Mở [Form minh chứng để học viên điền](https://docs.google.com/forms/d/e/1FAIpQLScV0ytYY6f-MFwn1hIcpJRk7m9AmFMvuSbv7H_yc9jBq7nHVg/viewform).
7. Nhập đúng mã, chọn đúng khóa, tải ảnh minh họa không có dữ liệu cá nhân rồi gửi.
8. Kiểm tra tab **Sheet_MinhChung** có kết quả **Đã khớp mã - Chờ Thủ quỹ duyệt**.
9. Mở **Apps Script → Lượt thực thi** nếu email hoặc đối soát không chạy.

Không chạy hàm xử lý trực tiếp bằng nút **Chạy**. Hãy gửi Form để Google tạo sự kiện thực.

## 9. Nếu báo “Không tìm thấy mã chuyển khoản”

- Đăng ký phải được xử lý trước; lấy mã trong **Sheet_DangKy** hoặc email.
- Dán nguyên mã, ví dụ `SDT26-A1B2C3D4`, vào câu hỏi **Mã chuyển khoản trong email**.
- Kiểm tra trigger `xuLyDangKy` đã chạy và có mã trong tab quản lý.
- Kiểm tra Form minh chứng đang ghi phản hồi vào đúng Sheet và tab **Form responses 3**.
- Nếu vừa cài trigger sau khi đã gửi Form, trigger không xử lý lại phản hồi cũ. Gửi một phản hồi mới bằng dữ liệu giả.

## 10. Áp dụng cho bộ Form/Sheet khác

1. Sao chép hai Form và tạo Sheet mới.
2. Liên kết cả hai Form về cùng Sheet mới.
3. Mở Apps Script gắn với Sheet mới và dán mã.
4. Sửa các hằng trong `CONFIG`: ID Sheet, tên tab phản hồi, link Form minh chứng, tên/tiêu đề khóa học, giá mỗi khóa.
5. Kiểm tra các câu hỏi mới vẫn có tiêu đề nhận diện được trong `normalizeRegistration_` và `normalizeProof_`.
6. Nhập lại các thuộc tính ngân hàng trong dự án Script mới.
7. Cài lại hai trigger trong dự án mới; trigger và thuộc tính không được sao chép cùng với mã.
8. Chạy thử bằng dữ liệu giả, rồi kiểm tra tab quản lý và **Lượt thực thi**.

Mã không phụ thuộc vào số thứ tự cột, nhưng vẫn cần tiêu đề câu hỏi tương ứng và tên các khóa học khớp với cấu hình.

## 11. Trước khi dùng thật

- Đổi Sheet từ **Bất kỳ ai có đường liên kết – Người chỉnh sửa** sang quyền hạn chế, chỉ quản lý tin cậy được sửa.
- Chỉ cho học viên quyền trả lời Form; không cấp quyền sửa Sheet hay Apps Script.
- Giữ Script và thông tin ngân hàng ở tài khoản quản lý tin cậy.
- Thử quy trình với dữ liệu giả sau khi đổi quyền.
- Chỉ thủ quỹ xác nhận tiền đã thực sự vào tài khoản.

