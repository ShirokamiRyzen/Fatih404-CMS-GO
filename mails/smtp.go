package mails

import (
	"context"
	"crypto/tls"
	"errors"
	"fmt"
	"net"
	"net/smtp"
	"strings"
	"time"

	"go.laravel.com/mail"
)

// SMTP delivers emails through a standard SMTP server (STARTTLS, implicit TLS, or plain).
type SMTP struct {
	Host       string
	Port       string
	Username   string
	Password   string
	Encryption string
}

func (s SMTP) Send(ctx context.Context, email *mail.Email) error {
	host := strings.TrimSpace(s.Host)
	if host == "" {
		return errors.New("smtp: MAIL_HOST is not configured")
	}

	port := strings.TrimSpace(s.Port)
	if port == "" {
		port = "587"
	}

	recipients := collectRecipients(email)
	if len(recipients) == 0 {
		return nil
	}

	raw, err := email.MIME(ctx)
	if err != nil {
		return fmt.Errorf("smtp: build MIME: %w", err)
	}

	addr := net.JoinHostPort(host, port)
	enc := strings.ToLower(strings.TrimSpace(s.Encryption))
	implicitTLS := enc == "ssl" || enc == "smtps" || (enc == "" && port == "465")

	dialer := net.Dialer{Timeout: 15 * time.Second}
	var conn net.Conn
	if implicitTLS {
		conn, err = tls.DialWithDialer(&dialer, "tcp", addr, &tls.Config{ServerName: host, MinVersion: tls.VersionTLS12})
	} else {
		conn, err = dialer.DialContext(ctx, "tcp", addr)
	}
	if err != nil {
		return fmt.Errorf("smtp: dial %s: %w", addr, err)
	}

	client, err := smtp.NewClient(conn, host)
	if err != nil {
		_ = conn.Close()
		return fmt.Errorf("smtp: create client: %w", err)
	}
	defer client.Close()

	if !implicitTLS && enc != "none" {
		if ok, _ := client.Extension("STARTTLS"); ok {
			if err := client.StartTLS(&tls.Config{ServerName: host, MinVersion: tls.VersionTLS12}); err != nil {
				return fmt.Errorf("smtp: starttls: %w", err)
			}
		}
	}

	if s.Username != "" {
		auth := smtp.PlainAuth("", s.Username, s.Password, host)
		if err := client.Auth(auth); err != nil {
			return fmt.Errorf("smtp: auth: %w", err)
		}
	}

	if err := client.Mail(email.From.Email); err != nil {
		return fmt.Errorf("smtp: mail from: %w", err)
	}
	for _, rcpt := range recipients {
		if err := client.Rcpt(rcpt); err != nil {
			return fmt.Errorf("smtp: rcpt %s: %w", rcpt, err)
		}
	}

	w, err := client.Data()
	if err != nil {
		return fmt.Errorf("smtp: data: %w", err)
	}
	if _, err := w.Write(raw); err != nil {
		_ = w.Close()
		return fmt.Errorf("smtp: write body: %w", err)
	}
	if err := w.Close(); err != nil {
		return fmt.Errorf("smtp: close body: %w", err)
	}

	return client.Quit()
}

func collectRecipients(email *mail.Email) []string {
	total := len(email.To) + len(email.CC) + len(email.BCC)
	if total == 0 {
		return nil
	}
	out := make([]string, 0, total)
	for _, a := range email.To {
		if a.Email != "" {
			out = append(out, a.Email)
		}
	}
	for _, a := range email.CC {
		if a.Email != "" {
			out = append(out, a.Email)
		}
	}
	for _, a := range email.BCC {
		if a.Email != "" {
			out = append(out, a.Email)
		}
	}
	return out
}
