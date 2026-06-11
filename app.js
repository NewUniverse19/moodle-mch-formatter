/**
 * Công cụ căn chỉnh đáp án MCH Moodle
 * Logic xử lý JavaScript thuần
 */

document.addEventListener('DOMContentLoaded', () => {
    // Khai báo các phần tử UI
    const txtInput = document.getElementById('txt-input');
    const txtOutput = document.getElementById('txt-output');
    const btnConvert = document.getElementById('btn-convert');
    const btnClear = document.getElementById('btn-clear');
    const btnLoadSample = document.getElementById('btn-load-sample');
    const btnCopy = document.getElementById('btn-copy');
    const btnDownloadHtml = document.getElementById('btn-download-html');
    const btnDownloadTxt = document.getElementById('btn-download-txt');
    const statFound = document.getElementById('stat-found');
    const statConverted = document.getElementById('stat-converted');
    const alertNoMch = document.getElementById('alert-no-mch');
    const alertSuccess = document.getElementById('alert-success');
    const toast = document.getElementById('toast');

    // Mẫu test mặc định theo yêu cầu của người dùng
    const sampleHTML = `<p><strong>1. {1:MCH:~A. </strong>c<strong>a</strong>r          <strong>~B.</strong> d<strong>a</strong>rk          <strong>~C.</strong> sm<strong>a</strong>rt          <strong>~=D.</strong> c<strong>a</strong>lculator}</p>
<p><strong>2.</strong> Mai and her mother are cooking rice and fish for dinner. They are in the ______.<br>{:MCH:~<strong>A.</strong> bedroom          ~<strong>B.</strong> bathroom          ~=<strong>C.</strong> kitchen          ~<strong>D.</strong> hall}</p>
<p><strong>3.</strong> This is a vertical question and must not be changed.<br>{:MCV:~A. One<br>~=B. Two<br>~C. Three}</p>`;

    // --- CÁC HÀM XỬ LÝ LOGIC ---

    /**
     * Tự động đóng các thẻ HTML chưa đóng bằng cách sử dụng DOM ảo của trình duyệt
     * @param {string} html 
     * @returns {string}
     */
    function closeUnclosedTags(html) {
        if (!html) return '';
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        return tempDiv.innerHTML;
    }

    /**
     * Chuẩn hóa khoảng trắng thừa trong chuỗi tùy chọn của MCH
     * Giữ nguyên khoảng trắng hợp lệ bên trong cụm từ (ví dụ: living room, New York)
     * @param {string} optionsText 
     * @returns {string}
     */
    function cleanMchOptions(optionsText) {
        if (!optionsText) return '';
        let cleaned = optionsText.trim();
        
        // Xóa các khoảng trắng thừa (từ 2 khoảng trắng trở lên) đứng trước dấu ~ hoặc ~= 
        // và có thể có thẻ HTML xen giữa (ví dụ: "          <strong>~B.</strong>" hoặc "          ~B.")
        cleaned = cleaned.replace(/\s+(<[^>]+>)*~/g, (match, htmlTags) => {
            return (htmlTags || '') + '~';
        });
        
        return cleaned;
    }

    /**
     * Loại bỏ thẻ đóng mồ côi (strong, span, b, em, i) ở đầu phương án đầu tiên
     * do bị lỗi thẻ bọc chồng chéo từ editor WYSIWYG
     * @param {string} optionsText 
     * @returns {string}
     */
    function removeOrphanTags(optionsText) {
        if (!optionsText) return '';
        // Tìm thẻ đóng </strong|b|span|em|i> xuất hiện ngay ở đầu phương án đầu tiên (sau dấu nhãn như ~A., ~=A.) và xóa nó
        return optionsText.replace(/^((?:~=?\s*)?(?:[A-Za-z0-9]\.?\s*)?)<\/(strong|b|span|em|i)>/i, '$1');
    }

    /**
     * Định dạng các nhãn đáp án (A., B., C.) tự động in đậm
     * và sửa lỗi in đậm lung tung lấn vào các ký tự phân cách của Cloze
     * @param {string} optionsText 
     * @returns {string}
     */
    function formatMchOptions(optionsText) {
        if (!optionsText) return '';
        
        // 1. Di chuyển thẻ mở <strong> hoặc <b> đứng trước dấu ~ ra sau dấu ~
        // Ví dụ: <strong>~B.</strong> -> ~<strong>B.</strong>
        let cleaned = optionsText.replace(/<(strong|b)>\s*(~=?)/gi, '$2<$1>');
        
        // 2. Tách thẻ bôi đậm bao trùm cả nhãn và đáp án: <strong>A. car</strong> -> A. <strong>car</strong>
        cleaned = cleaned.replace(/(~=?)\s*<(strong|b)>([A-Za-z0-9])\s*(\.|\:)\s*([^~]*?)<\/\2>/gi, (m, prefix, tag, char, separator, content) => {
            if (!content.trim()) {
                return `${prefix}<${tag}>${char}${separator}</${tag}>`;
            }
            return `${prefix}${char}${separator}<${tag}>${content}</${tag}>`;
        });
        
        // 3. Định dạng và in đậm nhãn phương án tự động (A. hoặc A:)
        // Thêm \s* ở cuối regex để nuốt khoảng trắng thừa ngay sau nhãn
        cleaned = cleaned.replace(/(~=?)\s*(?:<(strong|b)>)?\s*([A-Za-z0-9])\s*(\.|\:)\s*(?:<\/\2>)?\s*/gi, (m, prefix, tag, char, separator) => {
            return `${prefix}<strong>${char.toUpperCase()}${separator}</strong> `;
        });
        
        return cleaned;
    }

    /**
     * Thực hiện chuyển đổi HTML Cloze MCH
     * @param {string} inputHTML 
     */
    function processMoodleMCH(inputHTML) {
        if (!inputHTML.trim()) {
            showToast('Vui lòng nhập mã HTML nguồn!', 'warning');
            return;
        }

        let output = inputHTML;
        let convertedCount = 0;

        // 1. Tìm tất cả các biểu thức MCH / MULTICHOICE_H trong HTML nguồn để đếm tổng số
        // Cú pháp Cloze: {score:MCH:~A...~B...} hoặc {:MCH:~A...~B...}
        const mchRegex = /\{(\d*):(MCH|MULTICHOICE_H):([^{}]+?)\}/gi;
        const allMchs = inputHTML.match(mchRegex) || [];
        const foundCount = allMchs.length;

        statFound.textContent = foundCount;

        if (foundCount === 0) {
            statConverted.textContent = '0';
            alertNoMch.classList.remove('hidden');
            alertSuccess.classList.add('hidden');
            txtOutput.value = inputHTML; // Giữ nguyên nguồn nếu không tìm thấy
            showToast('Không tìm thấy câu hỏi MCH nào!', 'warning');
            return;
        }

        // Bước 1: Xử lý và bọc tất cả các biểu thức MCH bằng <span class="gre-mch-options">
        // Đồng thời làm sạch khoảng trắng thừa, thẻ đóng mồ côi và tự động in đậm nhãn
        output = output.replace(mchRegex, (match, points, type, options) => {
            convertedCount++;
            
            // Chuẩn hóa khoảng trắng trong tùy chọn
            const cleanedOptions = cleanMchOptions(options);
            
            // Xóa thẻ đóng mồ côi ở đầu tùy chọn
            const noOrphanOptions = removeOrphanTags(cleanedOptions);
            
            // Định dạng tự động in đậm nhãn và sửa in đậm lấn nhãn
            const formattedOptions = formatMchOptions(noOrphanOptions);
            
            // Ghép lại biểu thức Cloze đã chuẩn hóa
            const rebuiltMch = `{${points ? points : ''}:${type}:${formattedOptions}}`;
            
            // Mỗi Cloze MCH expression phải được giữ trên một dòng, không tự động xuống dòng bên trong `{...}`
            // Đảm bảo không có thẻ xuống dòng <br> hay \n bên trong biểu thức này
            const cleanSingleLineMch = rebuiltMch.replace(/<br\s*\/?>/gi, '').replace(/\r?\n|\r/g, ' ');

            return `<span class="gre-mch-options">${cleanSingleLineMch}</span>`;
        });

        // Bước 2: Tìm các thẻ <p> chứa <span class="gre-mch-options"> để chuyển đổi sang <div class="gre-mch-block">
        // Sử dụng regex không tham lam khớp với toàn bộ thẻ <p> có chứa span.gre-mch-options
        const pContainingMchRegex = /<p\b([^>]*)>((?:(?!<\/p>)(?!<p\b)[\s\S])*?<span class="gre-mch-options">[\s\S]*?<\/span>(?:(?!<\/p>)(?!<p\b)[\s\S])*?)<\/p>/gi;

        output = output.replace(pContainingMchRegex, (match, pAttrs, content) => {
            let cleanedContent = content.trim();
            
            // Khắc phục lỗi in đậm lấn toàn câu: <strong>[câu hỏi] <span...>...</span> </strong>
            // Nếu toàn bộ nội dung của thẻ p bị bao bọc bởi thẻ strong hoặc b toàn cục, ta bóc thẻ bọc này ra
            const globalStrongRegex = /^<(strong|b)>([\s\S]*?)<\/\1>$/i;
            let wasGloballyBolded = false;
            let boldTag = 'strong';
            
            if (globalStrongRegex.test(cleanedContent)) {
                wasGloballyBolded = true;
                cleanedContent = cleanedContent.replace(globalStrongRegex, (m, tag, inner) => {
                    boldTag = tag;
                    return inner;
                });
            }
            
            // Tự động chèn thẻ <br> trước mỗi thẻ <span class="gre-mch-options"> nếu trước nó chưa có thẻ xuống dòng <br>
            let processedContent = cleanedContent.replace(/(.*?)(<span class="gre-mch-options">)/gi, (m, beforeText, spanTag) => {
                const trimmedBefore = beforeText.trim();
                const hasBrAtEnd = /<br\s*\/?>\s*$/i.test(trimmedBefore);
                
                // Sửa/đóng các thẻ HTML lỗi trong beforeText một cách ĐỘC LẬP
                let fixedBefore = closeUnclosedTags(beforeText);
                
                // Nếu ban đầu toàn câu in đậm, ta bọc lại in đậm CHỈ cho phần câu hỏi (fixedBefore)
                if (wasGloballyBolded && fixedBefore.trim() && !fixedBefore.includes(`<${boldTag}>`)) {
                    fixedBefore = `<${boldTag}>${fixedBefore}</${boldTag}>`;
                }

                if (!fixedBefore.trim()) {
                    return spanTag;
                }
                
                if (hasBrAtEnd) {
                    return fixedBefore + '\n  ' + spanTag;
                }
                return fixedBefore + '<br>\n  ' + spanTag;
            });

            // Tự động sửa/đóng các thẻ HTML lỗi cho toàn bộ chuỗi đã xử lý
            const fixedContent = closeUnclosedTags(processedContent);

            // Xử lý class và các thuộc tính khác của thẻ <p> cũ để gán vào <div> mới
            let divAttrs = pAttrs ? pAttrs.trim() : '';
            if (divAttrs) {
                if (divAttrs.includes('class=')) {
                    divAttrs = divAttrs.replace(/class=["']([^"']*)["']/i, 'class="gre-mch-block $1"');
                } else {
                    divAttrs = `class="gre-mch-block" ${divAttrs}`;
                }
            } else {
                divAttrs = 'class="gre-mch-block"';
            }

            return `<div ${divAttrs}>\n  ${fixedContent}\n</div>`;
        });

        // Cập nhật kết quả lên giao diện
        txtOutput.value = output;
        statConverted.textContent = convertedCount;
        
        alertNoMch.classList.add('hidden');
        alertSuccess.classList.remove('hidden');
        showToast(`Đã chuyển đổi thành công ${convertedCount} câu MCH!`, 'success');
    }

    // --- SỰ KIỆN GIAO DIỆN ---

    // Sự kiện nút Chuyển đổi
    btnConvert.addEventListener('click', () => {
        processMoodleMCH(txtInput.value);
    });

    // Sự kiện nút Xóa nội dung
    btnClear.addEventListener('click', () => {
        txtInput.value = '';
        txtOutput.value = '';
        statFound.textContent = '0';
        statConverted.textContent = '0';
        alertNoMch.classList.add('hidden');
        alertSuccess.classList.add('hidden');
        showToast('Đã xóa sạch nội dung!', 'info');
    });

    // Sự kiện nút Nhập dữ liệu mẫu
    btnLoadSample.addEventListener('click', () => {
        txtInput.value = sampleHTML;
        showToast('Đã nhập dữ liệu mẫu để kiểm thử!', 'info');
        // Tự động cuộn đến khu vực nhập liệu
        txtInput.focus();
    });

    // Sự kiện nút Copy kết quả
    btnCopy.addEventListener('click', () => {
        const outputVal = txtOutput.value;
        if (!outputVal.trim()) {
            showToast('Không có nội dung để copy!', 'warning');
            return;
        }

        navigator.clipboard.writeText(outputVal)
            .then(() => {
                showToast('Đã copy mã HTML vào clipboard!', 'success');
            })
            .catch(err => {
                console.error('Lỗi khi copy: ', err);
                // Fallback nếu API Clipboard bị chặn
                txtOutput.select();
                document.execCommand('copy');
                showToast('Đã copy mã HTML vào clipboard!', 'success');
            });
    });

    // Hàm tải xuống tệp tin
    function downloadFile(content, fileName, contentType) {
        const a = document.createElement("a");
        const file = new Blob([content], { type: contentType });
        a.href = URL.createObjectURL(file);
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    // Sự kiện nút tải file HTML
    btnDownloadHtml.addEventListener('click', () => {
        const content = txtOutput.value;
        if (!content.trim()) {
            showToast('Không có nội dung để tải xuống!', 'warning');
            return;
        }
        downloadFile(content, 'moodle_quiz_converted.html', 'text/html');
        showToast('Đã tải xuống file .html!', 'success');
    });

    // Sự kiện nút tải file TXT
    btnDownloadTxt.addEventListener('click', () => {
        const content = txtOutput.value;
        if (!content.trim()) {
            showToast('Không có nội dung để tải xuống!', 'warning');
            return;
        }
        downloadFile(content, 'moodle_quiz_converted.txt', 'text/plain');
        showToast('Đã tải xuống file .txt!', 'success');
    });

    // Hàm hiển thị Toast thông báo đẹp mắt
    let toastTimeout;
    function showToast(message, type = 'success') {
        toast.textContent = message;
        
        // Đặt màu toast dựa trên loại
        if (type === 'success') {
            toast.style.background = '#10b981';
            toast.style.boxShadow = '0 10px 25px rgba(16, 185, 129, 0.4)';
        } else if (type === 'warning') {
            toast.style.background = '#f59e0b';
            toast.style.boxShadow = '0 10px 25px rgba(245, 158, 11, 0.4)';
        } else if (type === 'danger') {
            toast.style.background = '#ef4444';
            toast.style.boxShadow = '0 10px 25px rgba(239, 68, 68, 0.4)';
        } else {
            toast.style.background = '#6366f1';
            toast.style.boxShadow = '0 10px 25px rgba(99, 102, 241, 0.4)';
        }

        toast.classList.remove('hidden');

        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => {
            toast.classList.add('hidden');
        }, 3000);
    }
});
