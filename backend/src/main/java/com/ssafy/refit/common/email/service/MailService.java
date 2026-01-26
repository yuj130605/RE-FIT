package com.ssafy.refit.common.email.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

/**
 * 이메일 발송 서비스
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MailService {

    private final JavaMailSender mailSender;

    /**
     * 인증 코드 이메일 발송
     */
    public void sendVerificationCode(String to, String code) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(to);
            helper.setSubject("[RE:FIT] 인증 코드");
            helper.setText(createVerificationEmailContent(code), true); // true = HTML
            
            mailSender.send(message);
            log.debug("인증 코드 이메일 발송 성공 - 수신자: {}", to);
        } catch (MessagingException e) {
            log.error("인증 코드 이메일 발송 실패 - 수신자: {}, 오류: {}", to, e.getMessage());
            throw new RuntimeException("이메일 발송에 실패했습니다.", e);
        }
    }

    /**
     * 인증 코드 이메일 HTML 템플릿 생성
     */
    private String createVerificationEmailContent(String code) {
        return "<!DOCTYPE html>" +
            "<html>" +
            "<head>" +
            "    <meta charset=\"UTF-8\">" +
            "    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">" +
            "</head>" +
            "<body style=\"margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;\">" +
            "    <table role=\"presentation\" style=\"width: 100%; border-collapse: collapse;\">" +
            "        <tr>" +
            "            <td style=\"padding: 40px 0;\">" +
            "                <table role=\"presentation\" style=\"width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); overflow: hidden;\">" +
            "                    " +
            "                    <!-- Header -->" +
            "                    <tr>" +
            "                        <td style=\"background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;\">" +
            "                            <h1 style=\"margin: 0; color: #ffffff; font-size: 32px; font-weight: 700; letter-spacing: 2px;\">" +
            "                                RE:FIT" +
            "                            </h1>" +
            "                            <p style=\"margin: 10px 0 0; color: #e0e7ff; font-size: 14px;\">" +
            "                                Your Fashion, Reimagined" +
            "                            </p>" +
            "                        </td>" +
            "                    </tr>" +
            "                    " +
            "                    <!-- Content -->" +
            "                    <tr>" +
            "                        <td style=\"padding: 40px 30px;\">" +
            "                            <h2 style=\"margin: 0 0 20px; color: #333333; font-size: 24px; font-weight: 600;\">" +
            "                                회원가입 인증 코드" +
            "                            </h2>" +
            "                            <p style=\"margin: 0 0 30px; color: #666666; font-size: 16px; line-height: 1.6;\">" +
            "                                안녕하세요! RE:FIT에 가입해 주셔서 감사합니다.<br>" +
            "                                아래 인증 코드를 입력하여 회원가입을 완료해 주세요." +
            "                            </p>" +
            "                            " +
            "                            <!-- Verification Code Box -->" +
            "                            <div style=\"background: linear-gradient(135deg, #f5f7ff 0%, #e8ecff 100%); border-radius: 12px; padding: 30px; text-align: center; margin: 30px 0;\">" +
            "                                <p style=\"margin: 0 0 10px; color: #667eea; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;\">" +
            "                                    인증 코드" +
            "                                </p>" +
            "                                <div style=\"font-size: 48px; font-weight: 700; color: #667eea; letter-spacing: 8px; font-family: 'Courier New', monospace;\">" +
            "                                    " + code +
            "                                </div>" +
            "                            </div>" +
            "                            " +
            "                            <!-- Info Box -->" +
            "                            <div style=\"background-color: #fff9e6; border-left: 4px solid #ffc107; padding: 15px 20px; margin: 30px 0; border-radius: 4px;\">" +
            "                                <p style=\"margin: 0; color: #856404; font-size: 14px; line-height: 1.6;\">" +
            "                                    <strong>⏰ 유효시간:</strong> 이 코드는 발송 시점부터 <strong>5분간</strong> 유효합니다.<br>" +
            "                                    <strong>🔒 보안:</strong> 이 코드를 타인과 공유하지 마세요." +
            "                                </p>" +
            "                            </div>" +
            "                            " +
            "                            <p style=\"margin: 30px 0 0; color: #999999; font-size: 14px; line-height: 1.6;\">" +
            "                                본인이 요청하지 않은 인증 코드라면 이 이메일을 무시하셔도 됩니다." +
            "                            </p>" +
            "                        </td>" +
            "                    </tr>" +
            "                    " +
            "                    <!-- Footer -->" +
            "                    <tr>" +
            "                        <td style=\"background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e9ecef;\">" +
            "                            <p style=\"margin: 0 0 10px; color: #6c757d; font-size: 14px;\">" +
            "                                © 2026 RE:FIT. All rights reserved." +
            "                            </p>" +
            "                            <p style=\"margin: 0; color: #adb5bd; font-size: 12px;\">" +
            "                                이 이메일은 발신 전용입니다. 문의사항은 고객센터를 이용해 주세요." +
            "                            </p>" +
            "                        </td>" +
            "                    </tr>" +
            "                    " +
            "                </table>" +
            "            </td>" +
            "        </tr>" +
            "    </table>" +
            "</body>" +
            "</html>";
    }

    /**
     * 비밀번호 재설정 인증 코드 이메일 발송
     */
    public void sendPasswordResetCode(String to, String code) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(to);
            helper.setSubject("[RE:FIT] 비밀번호 재설정 인증 코드");
            helper.setText(createPasswordResetCodeEmailContent(code), true);
            
            mailSender.send(message);
            log.debug("비밀번호 재설정 인증 코드 이메일 발송 성공 - 수신자: {}", to);
        } catch (MessagingException e) {
            log.error("비밀번호 재설정 인증 코드 이메일 발송 실패 - 수신자: {}, 오류: {}", to, e.getMessage());
            throw new RuntimeException("이메일 발송에 실패했습니다.", e);
        }
    }

    /**
     * 비밀번호 재설정 인증 코드 이메일 HTML 템플릿 생성
     */
    private String createPasswordResetCodeEmailContent(String code) {
        return "<!DOCTYPE html>" +
            "<html>" +
            "<head>" +
            "    <meta charset=\"UTF-8\">" +
            "    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">" +
            "</head>" +
            "<body style=\"margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;\">" +
            "    <table role=\"presentation\" style=\"width: 100%; border-collapse: collapse;\">" +
            "        <tr>" +
            "            <td style=\"padding: 40px 0;\">" +
            "                <table role=\"presentation\" style=\"width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); overflow: hidden;\">" +
            "                    <tr>" +
            "                        <td style=\"background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;\">" +
            "                            <h1 style=\"margin: 0; color: #ffffff; font-size: 32px; font-weight: 700; letter-spacing: 2px;\">" +
            "                                RE:FIT" +
            "                            </h1>" +
            "                            <p style=\"margin: 10px 0 0; color: #e0e7ff; font-size: 14px;\">" +
            "                                Your Fashion, Reimagined" +
            "                            </p>" +
            "                        </td>" +
            "                    </tr>" +
            "                    <tr>" +
            "                        <td style=\"padding: 40px 30px;\">" +
            "                            <h2 style=\"margin: 0 0 20px; color: #333333; font-size: 24px; font-weight: 600;\">" +
            "                                비밀번호 재설정 인증 코드" +
            "                            </h2>" +
            "                            <p style=\"margin: 0 0 30px; color: #666666; font-size: 16px; line-height: 1.6;\">" +
            "                                비밀번호 재설정을 위한 인증 코드입니다.<br>" +
            "                                아래 인증 코드를 입력하여 본인 확인을 완료해 주세요." +
            "                            </p>" +
            "                            <div style=\"background: linear-gradient(135deg, #f5f7ff 0%, #e8ecff 100%); border-radius: 12px; padding: 30px; text-align: center; margin: 30px 0;\">" +
            "                                <p style=\"margin: 0 0 10px; color: #667eea; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;\">" +
            "                                    인증 코드" +
            "                                </p>" +
            "                                <div style=\"font-size: 48px; font-weight: 700; color: #667eea; letter-spacing: 8px; font-family: 'Courier New', monospace;\">" +
            "                                    " + code +
            "                                </div>" +
            "                            </div>" +
            "                            <div style=\"background-color: #fff9e6; border-left: 4px solid #ffc107; padding: 15px 20px; margin: 30px 0; border-radius: 4px;\">" +
            "                                <p style=\"margin: 0; color: #856404; font-size: 14px; line-height: 1.6;\">" +
            "                                    <strong>⏰ 유효시간:</strong> 이 코드는 발송 시점부터 <strong>5분간</strong> 유효합니다.<br>" +
            "                                    <strong>🔒 보안:</strong> 본인이 요청하지 않았다면 이 이메일을 무시하세요." +
            "                                </p>" +
            "                            </div>" +
            "                            <p style=\"margin: 30px 0 0; color: #999999; font-size: 14px; line-height: 1.6;\">" +
            "                                본인이 요청하지 않은 비밀번호 재설정이라면 즉시 고객센터로 문의해 주세요." +
            "                            </p>" +
            "                        </td>" +
            "                    </tr>" +
            "                    <tr>" +
            "                        <td style=\"background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e9ecef;\">" +
            "                            <p style=\"margin: 0 0 10px; color: #6c757d; font-size: 14px;\">" +
            "                                © 2026 RE:FIT. All rights reserved." +
            "                            </p>" +
            "                            <p style=\"margin: 0; color: #adb5bd; font-size: 12px;\">" +
            "                                이 이메일은 발신 전용입니다. 문의사항은 고객센터를 이용해 주세요." +
            "                            </p>" +
            "                        </td>" +
            "                    </tr>" +
            "                </table>" +
            "            </td>" +
            "        </tr>" +
            "    </table>" +
            "</body>" +
            "</html>";
    }

    /**
     * 임시 비밀번호 이메일 발송
     */
    public void sendTempPassword(String to, String tempPassword) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(to);
            helper.setSubject("[RE:FIT] 임시 비밀번호 발급");
            helper.setText(createTempPasswordEmailContent(tempPassword), true);
            
            mailSender.send(message);
            log.debug("임시 비밀번호 이메일 발송 성공 - 수신자: {}", to);
        } catch (MessagingException e) {
            log.error("임시 비밀번호 이메일 발송 실패 - 수신자: {}, 오류: {}", to, e.getMessage());
            throw new RuntimeException("이메일 발송에 실패했습니다.", e);
        }
    }

    /**
     * 임시 비밀번호 이메일 HTML 템플릿 생성
     */
    private String createTempPasswordEmailContent(String tempPassword) {
        return "<!DOCTYPE html>" +
            "<html>" +
            "<head>" +
            "    <meta charset=\"UTF-8\">" +
            "    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">" +
            "</head>" +
            "<body style=\"margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f5f5f5;\">" +
            "    <table role=\"presentation\" style=\"width: 100%; border-collapse: collapse;\">" +
            "        <tr>" +
            "            <td style=\"padding: 40px 0;\">" +
            "                <table role=\"presentation\" style=\"width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); overflow: hidden;\">" +
            "                    <tr>" +
            "                        <td style=\"background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;\">" +
            "                            <h1 style=\"margin: 0; color: #ffffff; font-size: 32px; font-weight: 700; letter-spacing: 2px;\">" +
            "                                RE:FIT" +
            "                            </h1>" +
            "                            <p style=\"margin: 10px 0 0; color: #e0e7ff; font-size: 14px;\">" +
            "                                Your Fashion, Reimagined" +
            "                            </p>" +
            "                        </td>" +
            "                    </tr>" +
            "                    <tr>" +
            "                        <td style=\"padding: 40px 30px;\">" +
            "                            <h2 style=\"margin: 0 0 20px; color: #333333; font-size: 24px; font-weight: 600;\">" +
            "                                임시 비밀번호 발급" +
            "                            </h2>" +
            "                            <p style=\"margin: 0 0 30px; color: #666666; font-size: 16px; line-height: 1.6;\">" +
            "                                요청하신 임시 비밀번호가 발급되었습니다.<br>" +
            "                                아래 임시 비밀번호로 로그인 후 <strong>반드시 비밀번호를 변경</strong>해 주세요." +
            "                            </p>" +
            "                            <div style=\"background: linear-gradient(135deg, #f5f7ff 0%, #e8ecff 100%); border-radius: 12px; padding: 30px; text-align: center; margin: 30px 0;\">" +
            "                                <p style=\"margin: 0 0 10px; color: #667eea; font-size: 14px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;\">" +
            "                                    임시 비밀번호" +
            "                                </p>" +
            "                                <div style=\"font-size: 36px; font-weight: 700; color: #667eea; letter-spacing: 4px; font-family: 'Courier New', monospace;\">" +
            "                                    " + tempPassword +
            "                                </div>" +
            "                            </div>" +
            "                            <div style=\"background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px 20px; margin: 30px 0; border-radius: 4px;\">" +
            "                                <p style=\"margin: 0; color: #856404; font-size: 14px; line-height: 1.6;\">" +
            "                                    <strong>🔒 보안 안내:</strong><br>" +
            "                                    • 로그인 후 즉시 비밀번호를 변경해 주세요.<br>" +
            "                                    • 이 비밀번호를 타인과 공유하지 마세요.<br>" +
            "                                    • 본인이 요청하지 않았다면 고객센터로 문의하세요." +
            "                                </p>" +
            "                            </div>" +
            "                        </td>" +
            "                    </tr>" +
            "                    <tr>" +
            "                        <td style=\"background-color: #f8f9fa; padding: 30px; text-align: center; border-top: 1px solid #e9ecef;\">" +
            "                            <p style=\"margin: 0 0 10px; color: #6c757d; font-size: 14px;\">" +
            "                                © 2026 RE:FIT. All rights reserved." +
            "                            </p>" +
            "                            <p style=\"margin: 0; color: #adb5bd; font-size: 12px;\">" +
            "                                이 이메일은 발신 전용입니다. 문의사항은 고객센터를 이용해 주세요." +
            "                            </p>" +
            "                        </td>" +
            "                    </tr>" +
            "                </table>" +
            "            </td>" +
            "        </tr>" +
            "    </table>" +
            "</body>" +
            "</html>";
    }
}
