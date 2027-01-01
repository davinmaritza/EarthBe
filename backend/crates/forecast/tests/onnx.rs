//! Membuktikan model LightGBM yang diekspor ke ONNX memberi hasil sama di Rust (M-5).

use std::path::{Path, PathBuf};

use earthbe_forecast::model::Model;
use serde::Deserialize;

const FEATURES: usize = 15;

#[derive(Deserialize)]
struct Cases {
    features: Vec<Vec<f32>>,
    expected: Vec<f64>,
}

fn fixture(name: &str) -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../../fixtures/onnx_smoke")
        .join(name)
}

fn model() -> Model {
    Model::load(&fixture("model.onnx"), FEATURES).expect("model harus bisa dimuat")
}

#[test]
fn m5_probabilities_match_lightgbm() {
    let text = std::fs::read_to_string(fixture("cases.json")).expect("cases.json");
    let cases: Cases = serde_json::from_str(&text).expect("JSON sah");

    let actual = model().predict(&cases.features).expect("prediksi");

    assert_eq!(actual.len(), cases.expected.len());
    for (i, (a, e)) in actual.iter().zip(&cases.expected).enumerate() {
        assert!((f64::from(*a) - e).abs() <= 1e-5, "baris {i}: {a} != {e}");
    }
}

#[test]
fn rows_with_the_wrong_number_of_features_are_rejected() {
    assert!(model().predict(&[vec![0.0; FEATURES - 1]]).is_err());
}

#[test]
fn no_rows_give_no_probabilities() {
    assert_eq!(model().predict(&[]).expect("prediksi"), Vec::<f32>::new());
}

#[test]
fn a_missing_model_file_is_an_error() {
    assert!(Model::load(&fixture("tidak-ada.onnx"), FEATURES).is_err());
}
