use std::{error::Error, path::Path, sync::Arc};

use tract_onnx::prelude::*;

type BoxError = Box<dyn Error + Send + Sync>;

/// Model LightGBM dalam format ONNX yang memberi satu peluang per baris fitur.
pub struct Model {
    plan: Arc<TypedRunnableModel>,
    features: usize,
}

impl Model {
    pub fn load(path: &Path, features: usize) -> Result<Self, BoxError> {
        let mut model = tract_onnx::onnx().model_for_path(path)?;
        // Jumlah baris dibiarkan bebas, jumlah fitur dikunci.
        let shape = [model.sym("N").to_dim(), features.to_dim()];
        model.set_input_fact(0, f32::fact(shape).into())?;
        // Keluaran lain adalah label kelas, yang tidak dipakai.
        model.select_outputs_by_name(["probabilities"])?;
        let plan = model.into_optimized()?.into_runnable()?;
        Ok(Self { plan, features })
    }

    /// Peluang kejadian untuk setiap baris, dalam urutan yang sama.
    pub fn predict(&self, rows: &[Vec<f32>]) -> Result<Vec<f32>, BoxError> {
        if rows.is_empty() {
            return Ok(Vec::new());
        }
        if let Some(row) = rows.iter().find(|row| row.len() != self.features) {
            return Err(format!("butuh {} fitur, dapat {}", self.features, row.len()).into());
        }
        let input = tract_ndarray::Array2::from_shape_vec(
            (rows.len(), self.features),
            rows.iter().flatten().copied().collect(),
        )?;
        let output = self.plan.run(tvec!(input.into_tensor().into()))?;
        let table = output[0].to_plain_array_view::<f32>()?;
        if table.shape() != [rows.len(), 2] {
            return Err(format!("bentuk keluaran tidak terduga: {:?}", table.shape()).into());
        }
        // Kolom 0 adalah peluang tidak terjadi, kolom 1 peluang terjadi.
        let happens = table.index_axis(tract_ndarray::Axis(1), 1);
        Ok(happens.iter().copied().collect())
    }
}
