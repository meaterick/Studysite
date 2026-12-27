"use client";

import dynamic from "next/dynamic";

// 조작하는 그림(실험)을 파일별로 나누어, 그 그림이 있는 화면에서만 받게 한다. 등록부(index.tsx)는 서버에서 실행되는데, 서버 쪽에서
// 가져온 클라이언트 컴포넌트는 나뉘지 않아 실험이 없는 레슨도 26개 파일을 모두 받는다. 그래서 이 파일을 거친다.
// import()는 dynamic() 안에 경로를 그대로 적어야 나뉜다. loading은 두지 않는다: 서버가 그린 그림이 처음부터 보이고, 화면을 옮길 때는
// 그림까지 준비된 뒤에 바뀌므로 자리가 흔들리지 않는다.

export const InteractiveGradientDescent = dynamic(() => import("./InteractiveGradientDescent"));

export const InteractiveBiasVariance = dynamic(() => import("./InteractiveBiasVariance"));

export const InteractiveConv = dynamic(() => import("./InteractiveConv"));

export const InteractiveAttention = dynamic(() => import("./InteractiveAttention"));

export const InteractiveDecodingTemperature = dynamic(() => import("./InteractiveDecodingTemperature"));

export const InteractiveThreshold = dynamic(() => import("./InteractiveThreshold"));

export const OhmsLawExperiment = dynamic(() => import("./OhmsLawExperiment"));

export const CircuitExperiment = dynamic(() => import("./ElectromagnetismExperiments").then((m) => m.CircuitExperiment));
export const CoulombExperiment = dynamic(() => import("./ElectromagnetismExperiments").then((m) => m.CoulombExperiment));
export const InductionExperiment = dynamic(() => import("./ElectromagnetismExperiments").then((m) => m.InductionExperiment));
export const RcExperiment = dynamic(() => import("./ElectromagnetismExperiments").then((m) => m.RcExperiment));
export const WaveExperiment = dynamic(() => import("./ElectromagnetismExperiments").then((m) => m.WaveExperiment));

export const AdcQuantizationExperiment = dynamic(() => import("./EmbeddedExperiments").then((m) => m.AdcQuantizationExperiment));
export const BinaryLedsExperiment = dynamic(() => import("./EmbeddedExperiments").then((m) => m.BinaryLedsExperiment));
export const RegisterBitsExperiment = dynamic(() => import("./EmbeddedExperiments").then((m) => m.RegisterBitsExperiment));
export const RtosScheduleExperiment = dynamic(() => import("./EmbeddedExperiments").then((m) => m.RtosScheduleExperiment));
export const TimerPwmExperiment = dynamic(() => import("./EmbeddedExperiments").then((m) => m.TimerPwmExperiment));
export const UartFrameExperiment = dynamic(() => import("./EmbeddedExperiments").then((m) => m.UartFrameExperiment));

export const CpuSchedulingExperiment = dynamic(() => import("./OsExperiments").then((m) => m.CpuSchedulingExperiment));
export const DiskSchedulingExperiment = dynamic(() => import("./OsExperiments").then((m) => m.DiskSchedulingExperiment));
export const PageReplacementExperiment = dynamic(() => import("./OsExperiments").then((m) => m.PageReplacementExperiment));
export const PagingTranslationExperiment = dynamic(() => import("./OsExperiments").then((m) => m.PagingTranslationExperiment));
export const ProcessStatesExperiment = dynamic(() => import("./OsExperiments").then((m) => m.ProcessStatesExperiment));
export const RaceInterleavingExperiment = dynamic(() => import("./OsExperiments").then((m) => m.RaceInterleavingExperiment));
export const SyscallBufferExperiment = dynamic(() => import("./OsExperiments").then((m) => m.SyscallBufferExperiment));

export const BoxModelExperiment = dynamic(() => import("./WebExperiments").then((m) => m.BoxModelExperiment));
export const CookieExperiment = dynamic(() => import("./WebExperiments").then((m) => m.CookieExperiment));
export const CorsExperiment = dynamic(() => import("./WebExperiments").then((m) => m.CorsExperiment));
export const EventBubblingExperiment = dynamic(() => import("./WebExperiments").then((m) => m.EventBubblingExperiment));
export const EventLoopExperiment = dynamic(() => import("./WebExperiments").then((m) => m.EventLoopExperiment));
export const FlexboxExperiment = dynamic(() => import("./WebExperiments").then((m) => m.FlexboxExperiment));
export const ListDiffExperiment = dynamic(() => import("./WebExperiments").then((m) => m.ListDiffExperiment));
export const PageLoadExperiment = dynamic(() => import("./WebExperiments").then((m) => m.PageLoadExperiment));
export const ReferenceCopyExperiment = dynamic(() => import("./WebExperiments").then((m) => m.ReferenceCopyExperiment));
export const RequestTimelineExperiment = dynamic(() => import("./WebExperiments").then((m) => m.RequestTimelineExperiment));

export const CascadeExperiment = dynamic(() => import("./HtmlCssExperiments").then((m) => m.CascadeExperiment));
export const ContrastExperiment = dynamic(() => import("./HtmlCssExperiments").then((m) => m.ContrastExperiment));
export const EasingExperiment = dynamic(() => import("./HtmlCssExperiments").then((m) => m.EasingExperiment));
export const FormDataExperiment = dynamic(() => import("./HtmlCssExperiments").then((m) => m.FormDataExperiment));
export const GridTracksExperiment = dynamic(() => import("./HtmlCssExperiments").then((m) => m.GridTracksExperiment));
export const SrcsetExperiment = dynamic(() => import("./HtmlCssExperiments").then((m) => m.SrcsetExperiment));
export const StackingExperiment = dynamic(() => import("./HtmlCssExperiments").then((m) => m.StackingExperiment));
export const UrlResolveExperiment = dynamic(() => import("./HtmlCssExperiments").then((m) => m.UrlResolveExperiment));

export const LazyPipelineExperiment = dynamic(() => import("./JsExperiments").then((m) => m.LazyPipelineExperiment));
export const RecursionExperiment = dynamic(() => import("./JsExperiments").then((m) => m.RecursionExperiment));
export const RegexMatchExperiment = dynamic(() => import("./JsExperiments").then((m) => m.RegexMatchExperiment));
export const SearchStepsExperiment = dynamic(() => import("./JsExperiments").then((m) => m.SearchStepsExperiment));
export const TimeZonesExperiment = dynamic(() => import("./JsExperiments").then((m) => m.TimeZonesExperiment));

export const ArrayGrowthExperiment = dynamic(() => import("./CExperiments").then((m) => m.ArrayGrowthExperiment));
export const BinarySearchExperiment = dynamic(() => import("./CExperiments").then((m) => m.BinarySearchExperiment));
export const BuildStagesExperiment = dynamic(() => import("./CExperiments").then((m) => m.BuildStagesExperiment));
export const CacheOrderExperiment = dynamic(() => import("./CExperiments").then((m) => m.CacheOrderExperiment));
export const CallStackExperiment = dynamic(() => import("./CExperiments").then((m) => m.CallStackExperiment));
export const HashBucketsExperiment = dynamic(() => import("./CExperiments").then((m) => m.HashBucketsExperiment));
export const IntConversionExperiment = dynamic(() => import("./CExperiments").then((m) => m.IntConversionExperiment));
export const LinkedListExperiment = dynamic(() => import("./CExperiments").then((m) => m.LinkedListExperiment));
export const PointerArithmeticExperiment = dynamic(() => import("./CExperiments").then((m) => m.PointerArithmeticExperiment));
export const PointerBoxesExperiment = dynamic(() => import("./CExperiments").then((m) => m.PointerBoxesExperiment));
export const SortingExperiment = dynamic(() => import("./CExperiments").then((m) => m.SortingExperiment));
export const StringBufferExperiment = dynamic(() => import("./CExperiments").then((m) => m.StringBufferExperiment));
export const StructPaddingExperiment = dynamic(() => import("./CExperiments").then((m) => m.StructPaddingExperiment));

export const AdditionOverflowExperiment = dynamic(() => import("./LogicExperiments").then((m) => m.AdditionOverflowExperiment));
export const NoiseWaveformExperiment = dynamic(() => import("./LogicExperiments").then((m) => m.NoiseWaveformExperiment));
export const NumberConverterExperiment = dynamic(() => import("./LogicExperiments").then((m) => m.NumberConverterExperiment));

export const AdderCircuitExperiment = dynamic(() => import("./LogicCircuitExperiments").then((m) => m.AdderCircuitExperiment));
export const CmosSwitchExperiment = dynamic(() => import("./LogicCircuitExperiments").then((m) => m.CmosSwitchExperiment));
export const EquivalenceExperiment = dynamic(() => import("./LogicCircuitExperiments").then((m) => m.EquivalenceExperiment));
export const ExpressionCircuitExperiment = dynamic(() => import("./LogicCircuitExperiments").then((m) => m.ExpressionCircuitExperiment));
export const GateExplorer = dynamic(() => import("./LogicCircuitExperiments").then((m) => m.GateExplorer));
export const NandConversionExperiment = dynamic(() => import("./LogicCircuitExperiments").then((m) => m.NandConversionExperiment));

export const AdderSubtractorExperiment = dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.AdderSubtractorExperiment));
export const DecoderExperiment = dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.DecoderExperiment));
export const HazardExperiment = dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.HazardExperiment));
export const MuxDiagram = dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.MuxDiagram));
export const MuxExperiment = dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.MuxExperiment));
export const RippleAdderDiagram = dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.RippleAdderDiagram));
export const SevenSegmentExperiment = dynamic(() => import("./LogicCombinationalExperiments").then((m) => m.SevenSegmentExperiment));

export const CounterExperiment = dynamic(() => import("./LogicSequentialExperiments").then((m) => m.CounterExperiment));
export const FlipFlopTypesExperiment = dynamic(() => import("./LogicSequentialExperiments").then((m) => m.FlipFlopTypesExperiment));
export const LatchFlipFlopExperiment = dynamic(() => import("./LogicSequentialExperiments").then((m) => m.LatchFlipFlopExperiment));
export const MasterSlaveDiagram = dynamic(() => import("./LogicSequentialExperiments").then((m) => m.MasterSlaveDiagram));
export const RegisterDiagram = dynamic(() => import("./LogicSequentialExperiments").then((m) => m.RegisterDiagram));
export const SetupTimingExperiment = dynamic(() => import("./LogicSequentialExperiments").then((m) => m.SetupTimingExperiment));
export const ShiftRegisterDiagram = dynamic(() => import("./LogicSequentialExperiments").then((m) => m.ShiftRegisterDiagram));
export const ShiftRegisterExperiment = dynamic(() => import("./LogicSequentialExperiments").then((m) => m.ShiftRegisterExperiment));
export const SrLatchDiagram = dynamic(() => import("./LogicSequentialExperiments").then((m) => m.SrLatchDiagram));
export const SrLatchExperiment = dynamic(() => import("./LogicSequentialExperiments").then((m) => m.SrLatchExperiment));

export const FsmDetectorExperiment = dynamic(() => import("./LogicStateExperiments").then((m) => m.FsmDetectorExperiment));
export const FsmEncodingExperiment = dynamic(() => import("./LogicStateExperiments").then((m) => m.FsmEncodingExperiment));
export const FsmStructureDiagram = dynamic(() => import("./LogicStateExperiments").then((m) => m.FsmStructureDiagram));
export const LutExperiment = dynamic(() => import("./LogicStateExperiments").then((m) => m.LutExperiment));
export const MemoryCellsDiagram = dynamic(() => import("./LogicStateExperiments").then((m) => m.MemoryCellsDiagram));
export const RamExperiment = dynamic(() => import("./LogicStateExperiments").then((m) => m.RamExperiment));
export const StateDiagram = dynamic(() => import("./LogicStateExperiments").then((m) => m.StateDiagram));

export const AluExperiment = dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.AluExperiment));
export const AluStructure = dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.AluStructure));
export const BoothExperiment = dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.BoothExperiment));
export const FloatAdditionExperiment = dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.FloatAdditionExperiment));
export const FloatExplorer = dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.FloatExplorer));
export const FloatFormat = dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.FloatFormat));
export const FloatSpacing = dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.FloatSpacing));
export const MultiplierExperiment = dynamic(() => import("./ArchitectureArithmeticExperiments").then((m) => m.MultiplierExperiment));

export const AccessTimeExperiment = dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.AccessTimeExperiment));
export const CacheOrganizations = dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.CacheOrganizations));
export const CacheStructure = dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.CacheStructure));
export const DirectMappedExperiment = dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.DirectMappedExperiment));
export const LocalityExperiment = dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.LocalityExperiment));
export const MemoryHierarchy = dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.MemoryHierarchy));
export const SetAssociativeExperiment = dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.SetAssociativeExperiment));
export const TlbBitsExperiment = dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.TlbBitsExperiment));
export const TlbCachePath = dynamic(() => import("./ArchitectureCacheExperiments").then((m) => m.TlbCachePath));

export const BusExperiment = dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.BusExperiment));
export const FalseSharing = dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.FalseSharing));
export const FlynnTaxonomy = dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.FlynnTaxonomy));
export const IoCostExperiment = dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.IoCostExperiment));
export const IoMemoryMap = dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.IoMemoryMap));
export const IoTimeline = dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.IoTimeline));
export const MesiExperiment = dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.MesiExperiment));
export const MesiStates = dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.MesiStates));
export const RaidExperiment = dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.RaidExperiment));
export const SimdExperiment = dynamic(() => import("./ArchitectureIoExperiments").then((m) => m.SimdExperiment));

export const AmdahlExperiment = dynamic(() => import("./ArchitectureExperiments").then((m) => m.AmdahlExperiment));
export const CpuTimeExperiment = dynamic(() => import("./ArchitectureExperiments").then((m) => m.CpuTimeExperiment));
export const InstructionCycleExperiment = dynamic(() => import("./ArchitectureExperiments").then((m) => m.InstructionCycleExperiment));
export const PowerExperiment = dynamic(() => import("./ArchitectureExperiments").then((m) => m.PowerExperiment));
export const WordMeaningExperiment = dynamic(() => import("./ArchitectureExperiments").then((m) => m.WordMeaningExperiment));

export const BranchFlush = dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.BranchFlush));
export const BranchPredictorExperiment = dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.BranchPredictorExperiment));
export const ControlSignalExperiment = dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.ControlSignalExperiment));
export const DatapathExperiment = dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.DatapathExperiment));
export const ForwardingPaths = dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.ForwardingPaths));
export const IssueScheduleExperiment = dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.IssueScheduleExperiment));
export const PipelineHazardExperiment = dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.PipelineHazardExperiment));
export const PipelineOverlap = dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.PipelineOverlap));
export const PipelineStagesExperiment = dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.PipelineStagesExperiment));
export const SingleCycleDatapath = dynamic(() => import("./ArchitecturePipelineExperiments").then((m) => m.SingleCycleDatapath));

export const InstructionEncoderExperiment = dynamic(() => import("./ArchitectureIsaExperiments").then((m) => m.InstructionEncoderExperiment));
export const RiscvArithmeticExperiment = dynamic(() => import("./ArchitectureIsaExperiments").then((m) => m.RiscvArithmeticExperiment));
export const RiscvBranchExperiment = dynamic(() => import("./ArchitectureIsaExperiments").then((m) => m.RiscvBranchExperiment));
export const RiscvMemoryExperiment = dynamic(() => import("./ArchitectureIsaExperiments").then((m) => m.RiscvMemoryExperiment));
export const RiscvStackExperiment = dynamic(() => import("./ArchitectureIsaExperiments").then((m) => m.RiscvStackExperiment));

export const CanonicalFormExperiment = dynamic(() => import("./LogicMapExperiments").then((m) => m.CanonicalFormExperiment));
export const FourVariableMapExperiment = dynamic(() => import("./LogicMapExperiments").then((m) => m.FourVariableMapExperiment));
export const ThreeVariableMapExperiment = dynamic(() => import("./LogicMapExperiments").then((m) => m.ThreeVariableMapExperiment));
