Pod::Spec.new do |s|
  s.name           = 'BarcodeImage'
  s.version        = '1.0.0'
  s.summary        = 'Reads the product barcodes of a photo'
  s.author         = 'caront'
  s.homepage       = 'https://github.com/caront/ca-passe'
  s.license        = 'MIT'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.swift'
end
