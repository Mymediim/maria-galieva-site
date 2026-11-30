<?php
/** Align envelope sender with the verified site domain for the 2 contact forms. */
if (!defined('ABSPATH')) { exit; }
add_action('phpmailer_init', function ($mailer) {
    $uri = isset($_SERVER['REQUEST_URI']) ? (string) $_SERVER['REQUEST_URI'] : '';
    if (!preg_match('~/contact-form-7/v1/contact-forms/(?:7|1798)/feedback/?(?:\?|$)~', $uri)) {
        return;
    }
    if ($mailer->Mailer === 'mail' && strtolower((string) $mailer->From) === 'hello@it-production.dev') {
        $mailer->Sender = 'hello@it-production.dev';
    }
}, 100);
