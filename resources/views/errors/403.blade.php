@extends('errors.layout')
@section('code', '403')
@section('title', 'عذراً، غير مصرح لك بالوصول')
@section('message', $exception?->getMessage() ?: 'ليس لديك الصلاحية الكافية لعرض هذه الصفحة أو تنفيذ هذا الإجراء.')
